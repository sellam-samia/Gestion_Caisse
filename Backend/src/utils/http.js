'use strict';
// PROPRIÉTAIRE : Personne A (gelé) — colle entre Express et les services.
const STATUS = {
  VALIDATION: 400, SAME_ENVELOPE: 400, PIN_INVALID: 401, NOT_FOUND: 404,
  ENVELOPE_ARCHIVED: 409, INSUFFICIENT_FUNDS: 409, AMOUNT_EXCEEDS_REMAINING: 409,
  FILE_ERROR: 500, DB_ERROR: 500, NOT_IMPLEMENTED: 501,
};

function send(res, r) {
  if (r && r.ok === false) return res.status(STATUS[r.code] || 500).json(r);
  return res.json(r);
}

/** handle(req => service(...)) : le service renvoie un Result (ou une promesse de Result). */
const handle = (fn) => (req, res, next) => {
  Promise.resolve().then(() => fn(req)).then((r) => send(res, r)).catch(next);
};

const body = (req) => req.body ?? {};
const pid = (req) => Number(req.params.id);
/** ?start=AAAA-MM-JJ&end=AAAA-MM-JJ (facultatifs) */
const periodFrom = (req) => ({ start: req.query.start, end: req.query.end });

module.exports = { handle, body, pid, periodFrom, send };
