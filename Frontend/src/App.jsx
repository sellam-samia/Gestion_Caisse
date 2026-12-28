import { useCallback, useEffect, useMemo, useState } from 'react';
import Sidebar from './components/Sidebar.jsx';
import Dashboard from './pages/dashboard/dashboard.jsx';
import Journal from './pages/journal/Journal.jsx';
import Sauvegarde from './pages/sauvegarde/sauvegarde.jsx';
import Rapport from './pages/rapport/rapport.jsx';
import Loans from './pages/loans/Loans.jsx';
import Audit from './pages/audit/Audit.jsx';
import Guide from './pages/guide/guide.jsx';
import Parametres from './pages/parametres/parametres.jsx';
import Pin from './pages/pin/pin.jsx';
import EnvelopeDetail from './pages/envelope/EnvelopeDetail.jsx';
import EnvelopeForm from './components/EnvelopeForm.jsx';
import Archived from './components/Archived.jsx';
import OperationModal from './components/OperationModal.jsx';
import InsufficientFundsModal from './components/InsufficientFundsModal.jsx';
import { api, euro } from './utils/api.js';
import { applyArabicTranslations, getInitialLanguage, getLocale, normalizeLanguage, stopArabicTranslations } from './i18n.js';

const PAGES = ['dash', 'journal', 'loans', 'backup', 'reports', 'audit', 'guide', 'settings', 'envelope', 'archived'];
const COLOR_MAP = {
  green: '#2f6f6a', blue: '#2f5d8a', orange: '#b5562f', purple: '#7b4a6b',
  red: '#a8325e', teal: '#2f6f6a', gray: '#8a8178',
};
const ICON_MAP = { zap: 'bolt', users: 'user', broom: 'home', moon: 'star' };
const VALID_ICONS = new Set(['user', 'bolt', 'hammer', 'star', 'heart', 'home']);

const localMonth = () => {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
};

function monthPeriod(month) {
  const [year, value] = month.split('-').map(Number);
  const lastDay = new Date(Date.UTC(year, value, 0)).getUTCDate();
  return {
    start: `${year}-${String(value).padStart(2, '0')}-01`,
    end: `${year}-${String(value).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`,
  };
}

function shiftMonth(month, offset) {
  const [year, value] = month.split('-').map(Number);
  const date = new Date(Date.UTC(year, value - 1 + offset, 1));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

function mapEnvelope(envelope) {
  const balanceCents = envelope.balanceCents ?? 0;
  const targetCents = envelope.targetCents ?? 0;
  const badge = balanceCents < 0
    ? { text: 'Solde négatif', kind: 'neg' }
    : envelope.lowBalance
      ? { text: 'Seuil bas', kind: 'low' }
      : envelope.activeLoans > 0
        ? { text: 'Prêt en cours', kind: 'loan' }
        : undefined;
  const icon = ICON_MAP[envelope.icon] ?? envelope.icon;

  return {
    ...envelope,
    color: COLOR_MAP[envelope.color] ?? (envelope.color?.startsWith('#') ? envelope.color : '#7a5130'),
    icon: VALID_ICONS.has(icon) ? icon : 'home',
    balance: euro(balanceCents),
    negative: balanceCents < 0,
    target: euro(targetCents),
    pct: targetCents > 0 ? Math.max(0, Math.min(100, Math.round((balanceCents / targetCents) * 100))) : 0,
    up: euro(envelope.totalInCents ?? 0),
    down: euro(envelope.totalOutCents ?? 0),
    alertBelow: envelope.alertThresholdCents,
    initial: envelope.initialCents,
    badge,
    extra: envelope.lowBalance && envelope.alertThresholdCents != null
      ? `alerte sous ${euro(envelope.alertThresholdCents)}`
      : envelope.activeLoans > 0
        ? `emprunts en cours : ${envelope.activeLoans}`
        : undefined,
  };
}

function mapArchivedEnvelope(envelope) {
  return {
    ...mapEnvelope(envelope),
    archivedOn: envelope.archivedAt?.slice(0, 10) ?? '',
    ops: '—',
  };
}

function mapMovement(row, envelopeId) {
  let type;
  if (row.type === 'IN') type = 'entree';
  else if (row.type === 'OUT') type = 'sortie';
  else if (row.type === 'TRANSFER') type = row.to_envelope_id === envelopeId ? 'permutation_recue' : 'permutation_emise';
  else if (row.type === 'LOAN') type = row.to_envelope_id === envelopeId ? 'emprunt_recu' : 'pret_emis';
  else type = row.to_envelope_id === envelopeId ? 'remboursement_recu' : 'remboursement_emis';

  return {
    id: row.id,
    date: row.op_date,
    type,
    reason: row.reason ?? '',
    ref: row.reference ?? '—',
    amount: row.amount_cents,
  };
}

export default function App() {
  const [page, setPage] = useState('dash');
  const [month, setMonth] = useState(localMonth);
  const [dashboard, setDashboard] = useState(null);
  const [archived, setArchived] = useState([]);
  const [structureName, setStructureName] = useState('');
  const [structureInfo, setStructureInfo] = useState({ name: '', address: '', manager: '' });
  const [pinEnabled, setPinEnabled] = useState(false);
  const [locked, setLocked] = useState(false);
  const [pinError, setPinError] = useState('');
  const [pinSubmitting, setPinSubmitting] = useState(false);
  const [selectedEnvelope, setSelectedEnvelope] = useState(null);
  const [envelopeDetails, setEnvelopeDetails] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [archivePending, setArchivePending] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const [envelopeForm, setEnvelopeForm] = useState({ open: false, envelope: null });
  const [modal, setModal] = useState({ open: false, type: 'entree' });
  const [insufficient, setInsufficient] = useState(null);
  const [resolvingInsufficient, setResolvingInsufficient] = useState(false);
  const [insufficientError, setInsufficientError] = useState('');
  const [operationEnvelopeId, setOperationEnvelopeId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState(() => getInitialLanguage());

  useEffect(() => {
    const isArabic = language === 'ar';
    document.documentElement.lang = isArabic ? 'ar' : 'fr';
    document.documentElement.dir = isArabic ? 'rtl' : 'ltr';
    localStorage.setItem('app-language', language);
    if (isArabic) applyArabicTranslations();
    else stopArabicTranslations();
  }, [language]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [page]);

  useEffect(() => {
    if (!archivePending || archiving) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setArchivePending(null);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [archivePending, archiving]);

  const period = useMemo(() => monthPeriod(month), [month]);
  const periodLabel = useMemo(
    () => new Intl.DateTimeFormat(getLocale(language), { month: 'long', year: 'numeric', timeZone: 'UTC' })
      .format(new Date(`${month}-01T12:00:00Z`)),
    [month, language],
  );
  const dashboardMatchesPeriod = dashboard?.period?.start === period.start && dashboard?.period?.end === period.end;

  const fetchDashboardData = useCallback(async () => {
    const query = new URLSearchParams(period).toString();
    return Promise.all([
      api(`/api/dashboard?${query}`),
      api('/api/envelopes?archived=1'),
      api('/api/settings'),
    ]);
  }, [period]);

  const applyDashboardData = ([data, archivedRows, settings]) => {
    const activeEnvelopes = data.envelopes.map(mapEnvelope);
    setDashboard({ ...data, envelopes: activeEnvelopes });
    setArchived(archivedRows.map(mapArchivedEnvelope));
    setLanguage(normalizeLanguage(settings.language));
    setStructureName(settings.structure_name ?? '');
    setStructureInfo({
      name: settings.structure_name ?? '',
      address: settings.address ?? '',
      manager: settings.manager_name ?? '',
    });
    setPinEnabled(settings.pin_enabled === 1);
    setSelectedEnvelope((current) => current
      ? activeEnvelopes.find((envelope) => envelope.id === current.id) ?? current
      : current);
  };

  const loadDashboard = useCallback(async () => {
    try {
      applyDashboardData(await fetchDashboardData());
      setError('');
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setLoading(false);
    }
  }, [fetchDashboardData]);

  useEffect(() => {
    let active = true;
    const loadInitialDashboard = async () => {
      try {
        const data = await fetchDashboardData();
        if (active) {
          applyDashboardData(data);
          setLocked(data[2].pin_enabled === 1);
          setError('');
        }
      } catch (loadError) {
        if (active) setError(loadError.message);
      } finally {
        if (active) setLoading(false);
      }
    };
    loadInitialDashboard();
    return () => { active = false; };
  }, [fetchDashboardData]);

  const loadEnvelopeDetails = async (id) => {
    setDetailLoading(true);
    setEnvelopeDetails(null);
    setError('');
    try {
      const query = new URLSearchParams({ envelope_id: String(id), pageSize: '100' }).toString();
      const [envelope, journal] = await Promise.all([
        api(`/api/envelopes/${id}`),
        api(`/api/journal?${query}`),
      ]);
      setEnvelopeDetails({
        ...envelope,
        initial: envelope.initialCents,
        alertBelow: envelope.alertThresholdCents,
        movements: journal.items.map((row) => mapMovement(row, id)),
        loans: [
          ...envelope.borrowed.map((loan) => ({
            dir: 'borrowed', other: loan.otherEnvelopeName,
            remaining: loan.remainingCents, initial: loan.initialCents,
          })),
          ...envelope.lent.map((loan) => ({
            dir: 'lent', other: loan.otherEnvelopeName,
            remaining: loan.remainingCents, initial: loan.initialCents,
          })),
        ],
      });
    } catch (loadError) {
      setError(loadError.message);
    } finally {
      setDetailLoading(false);
    }
  };

  const refreshAfterChange = async () => {
    await loadDashboard();
    if (page === 'envelope' && selectedEnvelope) {
      await loadEnvelopeDetails(selectedEnvelope.id);
    }
  };

  const lockApplication = () => {
    if (!pinEnabled) {
      setError('Activez la protection par code PIN dans Paramètres avant de verrouiller l’application.');
      return;
    }
    setPinError('');
    setError('');
    setLocked(true);
  };

  const verifyPin = async (pin) => {
    setPinSubmitting(true);
    setPinError('');
    try {
      const result = await api('/api/settings/pin/verify', {
        method: 'POST',
        body: JSON.stringify({ pin }),
      });
      if (!result.unlocked) throw new Error('Impossible de déverrouiller la caisse.');
      setLocked(false);
      setPinError('');
      setPage('dash');
    } catch (verificationError) {
      setPinError(verificationError.message);
    } finally {
      setPinSubmitting(false);
    }
  };

  const openOperation = (type = 'entree', envelope = null) => {
    setOperationEnvelopeId(envelope?.id ?? dashboard?.envelopes[0]?.id ?? '');
    setModal({ open: true, type });
  };
  const openEnvelope = (envelope) => {
    setSelectedEnvelope(envelope);
    setPage('envelope');
    loadEnvelopeDetails(envelope.id);
  };
  const openEnvelopeForm = (envelope = null) => setEnvelopeForm({ open: true, envelope });

  const saveEnvelope = async (form) => {
    const body = {
      name: form.name,
      description: form.description,
      color: form.color,
      icon: form.icon,
      targetCents: form.target,
      alertThresholdCents: form.alertBelow,
    };
    if (envelopeForm.envelope) {
      await api(`/api/envelopes/${envelopeForm.envelope.id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      });
    } else {
      await api('/api/envelopes', {
        method: 'POST',
        body: JSON.stringify({ ...body, initialCents: form.initial }),
      });
    }
    setEnvelopeForm({ open: false, envelope: null });
    refreshAfterChange();
  };

  const archiveEnvelope = (envelope) => setArchivePending(envelope);

  const confirmArchiveEnvelope = async () => {
    if (!archivePending || archiving) return;
    const envelope = archivePending;
    setArchiving(true);
    try {
      await api(`/api/envelopes/${envelope.id}/archive`, { method: 'POST' });
      setArchivePending(null);
      setSelectedEnvelope(null);
      setEnvelopeDetails(null);
      setPage('archived');
      await loadDashboard();
    } catch (actionError) {
      setArchivePending(null);
      setError(actionError.message);
    } finally {
      setArchiving(false);
    }
  };

  const reactivateEnvelope = async (envelope) => {
    try {
      await api(`/api/envelopes/${envelope.id}/unarchive`, { method: 'POST' });
      await loadDashboard();
      setPage('dash');
    } catch (actionError) {
      setError(actionError.message);
    }
  };

  const saveOperation = async (operation) => {
    const isIncome = operation.type === 'entree';
    const created = await api(`/api/operations/${isIncome ? 'income' : 'expense'}`, {
      method: 'POST',
      body: JSON.stringify({
        envelopeId: Number(operation.envelopeId),
        amountCents: Math.round(operation.amount * 100),
        opDate: operation.date,
        reason: operation.reason,
        reference: operation.ref,
      }),
    });
    if (operation.file) {
      const upload = new FormData();
      upload.append('file', operation.file);
      try {
        await api(`/api/attachments/operation/${created.id}/upload`, {
          method: 'POST',
          body: upload,
        });
      } catch (uploadError) {
        try {
          await api(`/api/operations/${created.id}`, { method: 'DELETE' });
        } catch (rollbackError) {
          setModal((current) => ({ ...current, open: false }));
          setError(`L’opération ${created.id} a été créée, mais le justificatif n’a pas pu être enregistré (${uploadError.message}). L’annulation de l’opération a également échoué (${rollbackError.message}).`);
          await refreshAfterChange();
          return;
        }
        throw uploadError;
      }
    }
    setModal((current) => ({ ...current, open: false }));
    refreshAfterChange();
  };

  const handleInsufficient = useCallback(async (expense) => {
    const check = await api('/api/insufficient/check', {
      method: 'POST',
      body: JSON.stringify({ envelopeId: expense.envelopeId, amountCents: expense.amountCents }),
    });
    const envelope = dashboard?.envelopes.find((item) => item.id === expense.envelopeId);
    if (!envelope) throw new Error('Enveloppe introuvable. Actualisez les données et réessayez.');
    setInsufficient({
      expense: { ...expense, envelopeName: envelope.name },
      check,
    });
    setInsufficientError('');
  }, [dashboard]);

  const resolveInsufficient = async (choice, payload) => {
    if (!insufficient || resolvingInsufficient) return;
    const { expense, check } = insufficient;
    const expenseBody = {
      envelopeId: expense.envelopeId,
      amountCents: expense.amountCents,
      opDate: expense.opDate,
      reason: expense.reason,
      reference: expense.reference,
    };
    setResolvingInsufficient(true);
    setInsufficientError('');
    try {
      if (check.sufficient) {
        await api('/api/operations/expense', {
          method: 'POST',
          body: JSON.stringify(expenseBody),
        });
      } else if (choice === 'negative') {
        await api('/api/insufficient/negative', {
          method: 'POST',
          body: JSON.stringify(expenseBody),
        });
      } else if (choice === 'loan') {
        await api('/api/insufficient/loan', {
          method: 'POST',
          body: JSON.stringify({ expense: expenseBody, lenderEnvelopeId: payload.lenderEnvelopeId }),
        });
      } else {
        await api('/api/insufficient/split', {
          method: 'POST',
          body: JSON.stringify({ expense: expenseBody, parts: payload.parts }),
        });
      }
      setInsufficient(null);
      setModal((current) => ({ ...current, open: false }));
      await refreshAfterChange();
    } catch (resolveError) {
      setInsufficientError(resolveError.message);
    } finally {
      setResolvingInsufficient(false);
    }
  };

  const envelopeOptions = (dashboard?.envelopes ?? []).map((envelope) => ({
    id: envelope.id,
    name: envelope.name,
    balance: (envelope.balanceCents ?? 0) / 100,
    balanceCents: envelope.balanceCents ?? 0,
    isArchived: envelope.isArchived,
  }));
  const totalBalance = (dashboard?.totalBalanceCents ?? 0) / 100;

  if (loading) {
    return <main className="app-loading" role="status">Connexion au backend et chargement des données…</main>;
  }

  if (locked && pinEnabled) {
    return <Pin
      structureName={structureName}
      error={pinError}
      submitting={pinSubmitting}
      onUnlock={verifyPin}
    />;
  }

  return (
    <div className="app">
      <Sidebar
        active={['envelope', 'archived'].includes(page) ? 'dash' : page}
        onNavigate={setPage}
        structureName={structureName}
        connected={Boolean(dashboard)}
        onLock={lockApplication}
        language={language}
      />

      <main className="main">
        {error && (
          <div className="app-error" role="alert">
            <span>{error}</span>
            <button type="button" className="link" onClick={() => loadDashboard()}>Réessayer</button>
          </div>
        )}
        {page === 'dash' && dashboardMatchesPeriod && (
          <>
            <Dashboard
              envelopes={dashboard.envelopes}
              language={language}
              archivedCount={dashboard.archivedCount}
              totalBalance={euro(dashboard.totalBalanceCents)}
              periodTotals={{
                income: euro(dashboard.totalInCents),
                expense: euro(dashboard.totalOutCents),
                incomeCount: dashboard.incomeCount,
                expenseCount: dashboard.expenseCount,
              }}
              period={dashboard.period}
              periodLabel={periodLabel}
              structureInfo={structureInfo}
              onPeriodChange={(offset) => setMonth((current) => shiftMonth(current, offset))}
              onEntry={() => openOperation('entree')}
              onExit={() => openOperation('sortie')}
              onSwap={() => setPage('loans')}
              onNewEnvelope={() => openEnvelopeForm()}
              onOpenEnvelope={openEnvelope}
              onArchived={() => setPage('archived')}
            />
          </>
        )}
        {page === 'dash' && !dashboardMatchesPeriod && !error && (
          <p role="status">Chargement du tableau de bord…</p>
        )}
        {page === 'envelope' && selectedEnvelope && (
          detailLoading ? (
            <p role="status">Chargement de l’enveloppe…</p>
          ) : envelopeDetails && (
            <EnvelopeDetail
              envelope={selectedEnvelope}
              details={envelopeDetails}
              onBack={() => setPage('dash')}
              onEntry={(envelope) => openOperation('entree', envelope)}
              onExit={(envelope) => openOperation('sortie', envelope)}
              onEdit={openEnvelopeForm}
              onArchive={archiveEnvelope}
              onOpenJournal={() => setPage('journal')}
              onOpenLoans={() => setPage('loans')}
            />
          )
        )}
        {page === 'archived' && (
          <Archived
            archived={archived}
            totalBalance={euro(dashboard?.totalBalanceCents ?? 0)}
            onBack={() => setPage('dash')}
            onReactivate={reactivateEnvelope}
            onOpenHistory={() => setPage('journal')}
          />
        )}
        {page === 'journal' && <Journal onOperation={openOperation} language={language} />}
        {page === 'loans' && (
          <Loans
            onDataChange={refreshAfterChange}
          />
        )}
        {page === 'audit' && <Audit />}
        {page === 'reports' && <Rapport language={language} />}
        {page === 'backup' && <Sauvegarde language={language} />}
        {page === 'guide' && <Guide onNavigate={setPage} language={language} />}
        {page === 'settings' && (
          <Parametres
            onLock={lockApplication}
            onDataChange={refreshAfterChange}
            language={language}
            onLanguageChange={setLanguage}
          />
        )}
        {!PAGES.includes(page) && (
          <div className="g placeholder">
            <h1>À venir</h1>
            <p>La page « {page} » n'est pas encore codée.</p>
          </div>
        )}
      </main>

      {archivePending && (
        <div className="om-overlay" onMouseDown={(event) => event.target === event.currentTarget && !archiving && setArchivePending(null)}>
          <section className="om-card" role="alertdialog" aria-modal="true" aria-labelledby="archive-confirm-title" aria-describedby="archive-confirm-message">
            <div className="om-head">
              <h2 id="archive-confirm-title">{language === 'ar' ? 'أرشفة الظرف؟' : 'Archiver cette enveloppe ?'}</h2>
            </div>
            <p id="archive-confirm-message">
              {language === 'ar'
                ? <>هل تريد أرشفة «{archivePending.name}»؟ سيُحتفظ بسجل الظرف ورصيده.</>
                : <>Archiver «{archivePending.name}» ? Son historique et son solde seront conservés.</>}
            </p>
            <div className="om-actions">
              <button className="btn" type="button" onClick={() => setArchivePending(null)} disabled={archiving} autoFocus>
                {language === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button className="btn primary" type="button" onClick={confirmArchiveEnvelope} disabled={archiving}>
                {language === 'ar' ? 'أرشفة' : 'Archiver'}
              </button>
            </div>
          </section>
        </div>
      )}

      <OperationModal
        key={`${modal.open}-${modal.type}-${operationEnvelopeId}`}
        open={modal.open}
        type={modal.type}
        initialEnvelopeId={operationEnvelopeId}
        onClose={() => {
          setInsufficient(null);
          setModal((current) => ({ ...current, open: false }));
        }}
        onSave={saveOperation}
        onInsufficient={handleInsufficient}
        envelopes={envelopeOptions}
        totalBalance={totalBalance}
      />
      {insufficient && (
        <InsufficientFundsModal
          expense={insufficient.expense}
          check={insufficient.check}
          envelopes={envelopeOptions}
          totalBalanceCents={dashboard?.totalBalanceCents ?? 0}
          error={insufficientError}
          busy={resolvingInsufficient}
          onCancel={() => { setInsufficient(null); setInsufficientError(''); }}
          onConfirm={resolveInsufficient}
        />
      )}
      {envelopeForm.open && (
        <EnvelopeForm
          envelope={envelopeForm.envelope}
          onClose={() => setEnvelopeForm({ open: false, envelope: null })}
          onSave={saveEnvelope}
        />
      )}
    </div>
  );
}
