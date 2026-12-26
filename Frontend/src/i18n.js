export const ARABIC = 'ar';
export const FRENCH = 'fr';

const translations = {
  fr: {
    dashboard: 'Tableau de bord',
    journal: 'Journal',
    loans: 'Emprunts',
    audit: 'Inventaire du coffre',
    reports: 'Rapports',
    backup: 'Sauvegarde',
    settings: 'Paramètres',
    guide: 'Guide',
    lock: 'Verrouiller',
    connected: 'Connecté · base locale',
    offline: 'Backend inaccessible',
    cash: 'CAISSE',
    documents: 'DOCUMENTS ET DONNÉES',
    application: 'APPLICATION',
    newEnvelope: 'Nouvelle enveloppe',
    entry: 'Entrée',
    exit: 'Sortie',
    swap: 'Permutation / Emprunt',
    envelopes: 'Enveloppes',
    archivedEnvelopes: 'Enveloppes archivées',
    totalVault: 'SOLDE TOTAL DU COFFRE (THÉORIQUE)',
    income: 'ENTRÉES',
    expense: 'SORTIES',
    operations: 'Opérations',
    activeEnvelopes: 'Enveloppes actives',
    archivedCount: 'Enveloppes archivées',
    situation: 'Situation de la caisse au',
    responsible: 'Responsable',
    monthly: 'MENSUEL',
  },
  ar: {
    dashboard: 'لوحة التحكم',
    journal: 'السجل',
    loans: 'القروض',
    audit: 'جرد الخزنة',
    reports: 'التقارير',
    backup: 'النسخ الاحتياطي',
    settings: 'الإعدادات',
    guide: 'الدليل',
    lock: 'قفل',
    connected: 'متصل · قاعدة محلية',
    offline: 'الخادم غير متاح',
    cash: 'الصندوق',
    documents: 'المستندات والبيانات',
    application: 'التطبيق',
    newEnvelope: 'ظرف جديد',
    entry: 'إيداع',
    exit: 'صرف',
    swap: 'تحويل / قرض',
    envelopes: 'الأظرف',
    archivedEnvelopes: 'الأظرف المؤرشفة',
    totalVault: 'الرصيد الإجمالي للخزنة (النظري)',
    income: 'الإيرادات',
    expense: 'المصروفات',
    operations: 'العمليات',
    activeEnvelopes: 'الأظرف النشطة',
    archivedCount: 'الأظرف المؤرشفة',
    situation: 'حالة الصندوق في',
    responsible: 'المسؤول',
    monthly: 'شهري',
  },
};

export function normalizeLanguage(value) {
  return value === ARABIC ? ARABIC : FRENCH;
}

export function getInitialLanguage(settingsLanguage) {
  return normalizeLanguage(settingsLanguage || localStorage.getItem('app-language') || document.documentElement.lang);
}

export function translate(language, key) {
  const lang = normalizeLanguage(language);
  return translations[lang][key] ?? translations.fr[key] ?? key;
}

const arabicText = {
  'Tableau de bord': 'لوحة التحكم',
  'Journal': 'السجل',
  'Journal général': 'السجل العام',
  'Emprunts': 'القروض',
  'Emprunts entre enveloppes': 'قروض بين الأظرف',
  'Inventaire du coffre': 'جرد الخزنة',
  'Rapports': 'التقارير',
  'Rapports et exports': 'التقارير والتصدير',
  'Sauvegarde': 'النسخ الاحتياطي',
  'Sauvegarde et restauration': 'النسخ الاحتياطي والاستعادة',
  'Paramètres': 'الإعدادات',
  'Guide': 'الدليل',
  'Verrouiller': 'قفل',
  'Nouvelle opération': 'عملية جديدة',
  'Nouvelle enveloppe': 'ظرف جديد',
  'Nouvel emprunt': 'قرض جديد',
  'Nouvelle permutation': 'تحويل جديد',
  'Entrée': 'إيداع',
  'Sortie': 'صرف',
  'Permutation / Emprunt': 'تحويل / قرض',
  'Enveloppes': 'الأظرف',
  'Enveloppes archivées': 'الأظرف المؤرشفة',
  'Détail de l’enveloppe': 'تفاصيل الظرف',
  'Modifier l’enveloppe': 'تعديل الظرف',
  'Archiver l’enveloppe': 'أرشفة الظرف',
  'Archiver': 'أرشفة',
  'Archives': 'الأرشيف',
  'Historique': 'السجل',
  'Historique des sauvegardes': 'سجل النسخ الاحتياطي',
  'Historique des vérifications': 'سجل عمليات الجرد',
  'En cours': 'قيد التنفيذ',
  'Emprunts terminés': 'القروض المسددة',
  'Aucun emprunt en cours.': 'لا يوجد قرض حالي.',
  'Aucun emprunt terminé.': 'لا يوجد قرض مسدد.',
  'Rembourser': 'تسديد',
  'Rembourser un emprunt': 'تسديد قرض',
  'Remboursement total': 'تسديد كامل',
  'Remboursement partiel': 'تسديد جزئي',
  'Confirmer le remboursement': 'تأكيد التسديد',
  'Aucun emprunt actif à rembourser.': 'لا يوجد قرض نشط للتسديد.',
  'Remboursé': 'مسدد',
  'Partiel': 'جزئي',
  'Initial': 'المبلغ الأولي',
  'Restant': 'المتبقي',
  'Restant dû': 'المبلغ المستحق',
  'Statut': 'الحالة',
  'Soldé le': 'تاريخ التسوية',
  'Prêteuse → Emprunteuse': 'المقرضة ← المقترضة',
  'Permutation entre enveloppes': 'تحويل بين الأظرف',
  'Emprunt (avec dette)': 'قرض (مع دين)',
  'Transfert définitif (sans dette)': 'تحويل نهائي (بدون دين)',
  'Type de permutation': 'نوع التحويل',
  'Enveloppe prêteuse *': 'الظرف المقرض *',
  'Enveloppe emprunteuse *': 'الظرف المقترض *',
  'Enveloppe source *': 'الظرف المصدر *',
  'Enveloppe destinataire *': 'الظرف المستلم *',
  'Montant *': 'المبلغ *',
  'Montant': 'المبلغ',
  'Date': 'التاريخ',
  'Motif': 'السبب',
  'Motifs fréquents': 'الأسباب المتكررة',
  'Référence': 'المرجع',
  'Justificatif (facultatif)': 'مستند إثبات (اختياري)',
  'Joindre une photo ou un scan': 'إرفاق صورة أو مسح',
  'Aucun justificatif. L’envoi des fichiers sera disponible prochainement.': 'لا يوجد مستند إثبات. سيكون رفع الملفات متاحًا قريبًا.',
  'Retirer': 'إزالة',
  'Solde de l\'enveloppe': 'رصيد الظرف',
  'Solde de l’enveloppe': 'رصيد الظرف',
  'Solde total du coffre': 'الرصيد الإجمالي للخزنة',
  'Solde insuffisant': 'الرصيد غير كافٍ',
  'Indiquez un motif pour pouvoir enregistrer.': 'أدخل سببًا لتتمكن من الحفظ.',
  'Annuler': 'إلغاء',
  'Fermer': 'إغلاق',
  'Enregistrer': 'حفظ',
  'Enregistrement…': 'جارٍ الحفظ…',
  'Enregistrer l’entrée': 'حفظ الإيداع',
  'Enregistrer l\'entrée': 'حفظ الإيداع',
  'Enregistrer la sortie': 'حفظ الصرف',
  'Enregistrer l’emprunt': 'حفظ القرض',
  'Enregistrer le transfert': 'حفظ التحويل',
  'Exporter CSV': 'تصدير CSV',
  'Export…': 'جارٍ التصدير…',
  'Filtres du journal': 'مرشحات السجل',
  'Recherche': 'بحث',
  'Période': 'الفترة',
  'Toutes les périodes': 'جميع الفترات',
  'Toutes': 'الكل',
  'Tous': 'الكل',
  'Type': 'النوع',
  'Réinitialiser': 'إعادة ضبط',
  'Opérations': 'عمليات',
  'Actions': 'الإجراءات',
  'Aucune opération ne correspond aux filtres.': 'لا توجد عملية مطابقة للمرشحات.',
  'Chargement du journal…': 'جارٍ تحميل السجل…',
  'Précédent': 'السابق',
  'Suivant': 'التالي',
  'Entrées': 'الإيرادات',
  'Sorties': 'المصروفات',
  'Modifier l’opération': 'تعديل العملية',
  'Modifier': 'تعديل',
  'Supprimer': 'حذف',
  'Écriture liée : non modifiable': 'عملية مرتبطة : غير قابلة للتعديل',
  'Billet de ': 'ورقة من ',
  'Pièce de ': 'عملة من ',
  'Identité de la structure': 'هوية الهيكل',
  'Ces informations apparaissent sur les relevés et exports PDF.': 'تظهر هذه المعلومات في الكشوف والتصديرات PDF.',
  'Nom': 'الاسم',
  'Adresse': 'العنوان',
  'Responsable': 'المسؤول',
  'Logo': 'الشعار',
  'Aucun logo enregistré': 'لا يوجد شعار محفوظ',
  'Chemin du fichier sur le serveur': 'مسار الملف على الخادم',
  'Enregistrer le logo': 'حفظ الشعار',
  'Langue et direction': 'اللغة واتجاه العرض',
  'Basculable à chaud, avec gestion de l’affichage de droite à gauche (RTL).': 'يمكن التغيير مباشرة مع دعم العرض من اليمين إلى اليسار (RTL).',
  'Français': 'الفرنسية',
  'العربية': 'العربية',
  'Devise et format': 'العملة والتنسيق',
  'Symbole': 'الرمز',
  'Format des nombres': 'تنسيق الأرقام',
  'Afficher les centimes': 'عرض السنتات',
  'Motifs types': 'الأسباب المعتادة',
  'Listes de motifs fréquents pour accélérer la saisie.': 'قائمة بالأسباب المتكررة لتسريع الإدخال.',
  'Nouveau motif…': 'سبب جديد…',
  'Ajouter': 'إضافة',
  'Périodes budgétaires': 'الفترات الميزانية',
  'Mensuelle': 'شهرية',
  'Annuelle': 'سنوية',
  'Libre (dates au choix)': 'حر (تواريخ اختيارية)',
  'Du': 'من',
  'Au': 'إلى',
  'Sauvegarde automatique': 'النسخ الاحتياطي التلقائي',
  'Sauvegarder à la fermeture de l’application': 'النسخ الاحتياطي عند إغلاق التطبيق',
  'Dossier côté serveur': 'مجلد على الخادم',
  'Alertes de seuil bas': 'تنبيهات الرصيد المنخفض',
  'Activer les alertes de seuil bas': 'تفعيل تنبيهات الرصيد المنخفض',
  'Soldes négatifs (découvert)': 'الأرصدة السالبة (السحب على المكشوف)',
  'Autoriser les soldes négatifs': 'السماح بالأرصدة السالبة',
  'Comportement': 'السلوك',
  'Avertissement simple': 'تحذير بسيط',
  'Demander une confirmation': 'طلب تأكيد',
  'Ordre d’affichage des enveloppes': 'ترتيب عرض الأظرف',
  'Sécurité': 'الأمان',
  'Protéger l’application par un code PIN': 'حماية التطبيق برمز PIN',
  'Nouveau code PIN': 'رمز PIN جديد',
  'Confirmer': 'تأكيد',
  'Verrouiller maintenant': 'القفل الآن',
  'Adaptez l’application à votre structure.': 'اضبط التطبيق حسب هيئتكم.',
  'Enregistrer les paramètres': 'حفظ الإعدادات',
  'Paramètres enregistrés dans le backend.': 'تم حفظ الإعدادات في الخادم.',
  'Chargement des paramètres…': 'جارٍ تحميل الإعدادات…',
  'janvier': 'يناير',
  'février': 'فبراير',
  'mars': 'مارس',
  'avril': 'أبريل',
  'mai': 'مايو',
  'juin': 'يونيو',
  'juillet': 'يوليو',
  'août': 'أغسطس',
  'septembre': 'سبتمبر',
  'octobre': 'أكتوبر',
  'novembre': 'نوفمبر',
  'décembre': 'ديسمبر',
  'Transfert définitif': 'تحويل نهائي',
  'Transfert': 'تحويل',
  'Emprunt': 'قرض',
  'Remboursement': 'تسديد',
  'État des emprunts (PDF)': 'حالة القروض (PDF)',
  'Toutes les opérations, de la plus récente à la plus ancienne.': 'جميع العمليات، من الأحدث إلى الأقدم.',
  'Dettes internes : le total du coffre n’est jamais modifié par un emprunt.': 'ديون داخلية: لا يتغير إجمالي الخزنة عند إنشاء قرض.',
  'Relevé global': 'كشف عام',
  'Relevé par enveloppe': 'كشف حسب الظرف',
  'État des emprunts': 'حالة القروض',
  'Export Excel / CSV': 'تصدير Excel / CSV',
  'Générer le PDF': 'إنشاء PDF',
  'Génération…': 'جارٍ الإنشاء…',
  'Inclure': 'تضمين',
  'Emprunts actifs et historique': 'القروض النشطة والسجل',
  'Emprunts actifs seulement': 'القروض النشطة فقط',
  'Excel (.xlsx)': 'Excel (.xlsx)',
  'CSV': 'CSV',
  'Aperçu du relevé global': 'معاينة الكشف العام',
  'Relevé global ·': 'كشف عام ·',
  'Solde global': 'الرصيد الإجمالي',
  'Total des entrées': 'إجمالي الإدخالات',
  'Total des sorties': 'إجمالي المخرجات',
  'Imprimer le dernier PDF': 'طباعة آخر PDF',
  'Télécharger le relevé': 'تنزيل الكشف',
  'Votre structure': 'هيئتكم',
  'Caisse': 'الصندوق',
  'Les informations de votre structure figurent automatiquement sur les relevés générés par le backend.': 'تظهر معلومات الهيكل تلقائيًا في المستندات التي ينشئها الخادم.',
  'Solde global, entrées, sorties et soldes des enveloppes sur la période choisie.': 'الرصيد الإجمالي والإدخالات والمخرجات وأرصدة الأظرف للفترة المختارة.',
  'Solde initial, entrées, sorties, solde actuel et historique des opérations.': 'الرصيد الأولي والإدخالات والمخرجات والرصيد الحالي وسجل العمليات.',
  'Emprunts actifs, montants initiaux, remboursements et montants restants.': 'القروض النشطة والمبالغ الأولية والمدفوعات والمبالغ المتبقية.',
  'Choisissez les données à exporter pour': 'اختر البيانات المراد تصديرها للفترة',
  'Vérifications du coffre': 'عمليات جرد الخزنة',
  'Enveloppes et soldes': 'الأظرف والأرصدة',
  'Sauvegarde manuelle': 'نسخ احتياطي يدوي',
  'Restaurer une sauvegarde': 'استعادة نسخة احتياطية',
  'Sauvegarder maintenant': 'النسخ الاحتياطي الآن',
  'Télécharger la dernière sauvegarde': 'تنزيل آخر نسخة احتياطية',
  'Sauvegarder à la fermeture': 'النسخ عند إغلاق التطبيق',
  'Enregistrer la configuration': 'حفظ الإعدادات',
  'Vérifier le fichier': 'التحقق من الملف',
  'Vérification…': 'جارٍ التحقق…',
  'Restaurer cette sauvegarde…': 'استعادة هذه النسخة…',
  'Restauration…': 'جارٍ الاستعادة…',
  'Fichier / erreur': 'الملف / الخطأ',
  'Taille': 'الحجم',
  'Action': 'الإجراء',
  'Télécharger': 'تنزيل',
  'Réussie': 'نجح',
  'Échec': 'فشل',
  'Automatique': 'تلقائي',
  'Manuelle': 'يدوي',
  'Avant restauration': 'قبل الاستعادة',
  'Aucune sauvegarde dans l’historique.': 'لا توجد نسخ احتياطية في السجل.',
  'Les chemins désignent des dossiers accessibles au serveur, pas au navigateur.': 'المسارات تشير إلى مجلدات يتيحها الخادم وليست متاحة للمتصفح.',
  'Solde théorique': 'الرصيد النظري',
  'Calculatrice de billets et pièces': 'حاسبة الأوراق والنقود المعدنية',
  'Montant physique compté': 'المبلغ المادي المحسوب',
  'Écart (physique – théorique)': 'الفرق (المادي – النظري)',
  'Écart nul': 'لا يوجد فرق',
  'Excédent': 'فائض',
  'Manquant': 'نقص',
  'Commentaire (facultatif)': 'ملاحظة (اختياري)',
  'Enregistrer dans l’historique': 'حفظ في السجل',
  'Vérification enregistrée dans la base.': 'تم حفظ عملية الجرد في قاعدة البيانات.',
  'Théorique': 'النظري',
  'Physique': 'المادي',
  'Écart': 'الفرق',
  'Résultat': 'النتيجة',
  'Aucune vérification enregistrée.': 'لا توجد عمليات جرد محفوظة.',
  'Comparez l’argent réellement présent avec le solde théorique calculé par l’application.': 'قارن النقود الموجودة فعليًا بالرصيد النظري الذي يحسبه التطبيق.',
};

export function getLocale(language) {
  return normalizeLanguage(language) === ARABIC ? 'ar' : 'fr-FR';
}

export function applyArabicTranslations() {
  if (normalizeLanguage(document.documentElement.lang) !== ARABIC) return;

  const translateText = (text) => {
    if (!text) return text;
    const exact = arabicText[text];
    if (exact) return exact;

    let translated = text;
    const entries = Object.entries(arabicText).sort((a, b) => b[0].length - a[0].length);
    for (const [from, to] of entries) {
      translated = translated.split(from).join(to);
    }
    return translated;
  };

  const walk = () => {
    const attributes = ['placeholder', 'title', 'aria-label'];
    window.__caisseOriginalAttributes ??= new WeakMap();
    window.__caisseOriginalText ??= new WeakMap();
    document.querySelectorAll('body *').forEach((element) => {
      attributes.forEach((attribute) => {
        if (element.hasAttribute(attribute)) {
          const value = element.getAttribute(attribute);
          const next = translateText(value);
          if (next !== value) {
            const originals = window.__caisseOriginalAttributes.get(element) ?? {};
            if (originals[attribute] === undefined) originals[attribute] = value;
            window.__caisseOriginalAttributes.set(element, originals);
            element.setAttribute(attribute, next);
          }
        }
      });
    });

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const next = translateText(node.textContent);
      if (next !== node.textContent) {
        if (!window.__caisseOriginalText.has(node)) window.__caisseOriginalText.set(node, node.textContent);
        node.textContent = next;
      }
    });
  };

  walk();
  if (!window.__caisseTranslationObserver) {
    window.__caisseTranslationObserver = new MutationObserver(walk);
  } else {
    window.__caisseTranslationObserver.disconnect();
  }
  window.__caisseTranslationObserver.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true });
}

export function stopArabicTranslations() {
  window.__caisseTranslationObserver?.disconnect();
  document.querySelectorAll('body *').forEach((element) => {
    const originals = window.__caisseOriginalAttributes?.get(element);
    if (originals) {
      Object.entries(originals).forEach(([attribute, value]) => element.setAttribute(attribute, value));
    }
  });
  if (window.__caisseOriginalText) {
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      if (window.__caisseOriginalText.has(node)) node.textContent = window.__caisseOriginalText.get(node);
    });
  }
}
