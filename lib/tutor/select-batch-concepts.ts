import {
  isRetiredConcept,
  plannableConcepts,
  RULEBOOK_SECTION_CONCEPT_TAGS,
  SYSTEM_BUILT_CONCEPT_TAGS,
  type ConceptTag,
} from '@/lib/schemas/exercise';
import type { ConceptAttempt, ConceptMastery } from '@/lib/db/queries/mastery';
import type { WeakConceptTarget } from '@/lib/tutor/mastery';

// Phase 2 (spec 14): a batch is composed 50/50 — roughly half its
// transactions INCREASE complexity on concepts the learner has shown strength
// in, half DIG DEEPER into concepts they got wrong. This selector produces
// the two concept lists that composition is built from. Pure and
// deterministic: same inputs, same lists, alphabetical ordering inside each
// side so generation prompts are reproducible.
//
// Caps keep the batch coherent rather than a survey: at most 3 concepts per
// side (a 10-12 transaction batch across more than ~6 concepts stops
// teaching anything in depth).
const MAX_CONCEPTS_PER_SIDE = 3;
const NEW_TOPIC_MASTERY_THRESHOLD = 2;

export type BatchConceptPlan = {
  strengths: ConceptTag[];
  weaknesses: ConceptTag[];
};

export function selectBatchConcepts(
  target: WeakConceptTarget,
  attempts: ConceptAttempt[],
  masteryMap: Map<ConceptTag, ConceptMastery>,
): BatchConceptPlan {
  // Latest attempt result per concept (attempts arrive oldest-first from the
  // query; walking forward leaves the newest in the map).
  const latestResult = new Map<ConceptTag, 'pass' | 'fail'>();
  for (const attempt of attempts) {
    latestResult.set(attempt.concept_tag, attempt.result);
  }

  // Weaknesses first (the primary target always leads), so a concept can
  // never appear on both sides.
  const weaknessSet = new Set<ConceptTag>([target.conceptTag]);
  const weaknessCandidates = [...latestResult.entries()]
    .filter(([, result]) => result === 'fail')
    .map(([tag]) => tag)
    // Retired concepts (narration, 2026-09-10) still have old attempt rows;
    // they are never a weakness to dig into.
    .filter((tag) => tag !== target.conceptTag && !isRetiredConcept(tag))
    .sort();
  for (const tag of weaknessCandidates) {
    if (weaknessSet.size >= MAX_CONCEPTS_PER_SIDE) {
      break;
    }
    weaknessSet.add(tag);
  }

  // One new rulebook topic every month (owner, 2026-09-11): the first
  // rulebook-section concept the learner has never attempted rides along
  // as a weakness once they hold the basics (two mastered concepts, the
  // documents-mode bar), even while an escalation or reinforcement keeps
  // the primary target — otherwise the advances waited on a Trial Balance
  // escalation for months. It takes the last weakness slot.
  const masteredCount = [...masteryMap.values()].filter((m) => m.status === 'mastered' && !isRetiredConcept(m.concept_tag)).length;
  if (masteredCount >= NEW_TOPIC_MASTERY_THRESHOLD) {
    const nextNewTopic = RULEBOOK_SECTION_CONCEPT_TAGS.find(
      (tag) => tag !== target.conceptTag && !masteryMap.has(tag) && !latestResult.has(tag),
    );
    if (nextNewTopic && !weaknessSet.has(nextNewTopic)) {
      if (weaknessSet.size >= MAX_CONCEPTS_PER_SIDE) {
        weaknessSet.delete([...weaknessSet][weaknessSet.size - 1]);
      }
      weaknessSet.add(nextNewTopic);
    }
  }

  // Unfinished topics come back every month (owner, 2026-12-10). A topic
  // the learner has met but not mastered used to wait until the target
  // reached it, one topic at a time: after 16 months Prajwal had 10 of 19
  // mastered, and the advances, on account, TDS on receipt and the two GST
  // month-end entries had not been given since his first week. Now:
  //   - the GST set-off and GST payment return whenever they are unfinished.
  //     The system writes them itself, so they ask nothing of the plan and
  //     take no slot. An unfinished payment always brings the set-off, even
  //     a mastered one: with no set-off there is no payable to pay, and the
  //     payment could never be attempted again.
  //   - the weakness slots the target, the failed topics and the new topic
  //     left free go to the unfinished topics unseen the longest. A topic
  //     that was in the latest month is coming round by itself and is left.
  // The cap of three stays, counted on the topics the model has to plan.
  const lastSeen = new Map<ConceptTag, string>();
  for (const attempt of attempts) {
    lastSeen.set(attempt.concept_tag, attempt.created_at);
  }
  const latestExerciseId = attempts.length > 0 ? attempts[attempts.length - 1].exercise_id : null;
  const inLatestMonth = new Set(attempts.filter((attempt) => attempt.exercise_id === latestExerciseId).map((attempt) => attempt.concept_tag));
  const systemBuilt = SYSTEM_BUILT_CONCEPT_TAGS as readonly ConceptTag[];
  const unfinished = (tag: ConceptTag) => lastSeen.has(tag) && !isRetiredConcept(tag) && masteryMap.get(tag)?.status !== 'mastered';

  for (const tag of systemBuilt) {
    if (unfinished(tag)) {
      weaknessSet.add(tag);
    }
  }
  if (weaknessSet.has('gst_payment')) {
    weaknessSet.add('gst_set_off');
  }

  const returning = [...lastSeen.keys()]
    .filter((tag) => unfinished(tag) && !weaknessSet.has(tag) && !inLatestMonth.has(tag) && !systemBuilt.includes(tag))
    .sort((a, b) => (lastSeen.get(a) ?? '').localeCompare(lastSeen.get(b) ?? '') || a.localeCompare(b));
  for (const tag of returning) {
    if (plannableConcepts([...weaknessSet]).length >= MAX_CONCEPTS_PER_SIDE) {
      break;
    }
    weaknessSet.add(tag);
  }

  const strengths = [...masteryMap.values()]
    .filter(
      (mastery) =>
        !isRetiredConcept(mastery.concept_tag) &&
        !weaknessSet.has(mastery.concept_tag) &&
        !mastery.escalation_active &&
        (mastery.status === 'mastered' || mastery.consecutive_clean_count >= 2),
    )
    .map((mastery) => mastery.concept_tag)
    .sort()
    .slice(0, MAX_CONCEPTS_PER_SIDE);

  return { strengths, weaknesses: [...weaknessSet] };
}
