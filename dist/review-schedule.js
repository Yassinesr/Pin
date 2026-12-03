(() => {
  "use strict";

  const day = 24 * 60 * 60 * 1000;
  const retry = 10 * 60 * 1000;
  const intervals = [1, 3, 7, 14, 30];

  function next(record, remembered, now = Date.now()) {
    if (!remembered) return { stage: -1, dueAt: now + retry };
    const prior = Number.isInteger(record?.stage) ? record.stage : -1;
    // An early recall can confirm a card without advancing its review interval.
    if (prior >= 0 && record.dueAt > now) return { stage: prior, dueAt: record.dueAt };
    const stage = Math.min(Math.max(prior + 1, 0), intervals.length - 1);
    return { stage, dueAt: now + day * intervals[stage] };
  }

  window.PinReviewSchedule = { next };
})();
