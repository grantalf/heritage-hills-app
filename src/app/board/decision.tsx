import { Gavel, TriangleAlert } from 'lucide-react-native';

import { BoardForm, BoardOnly, BothReaders, KeptWords, MissingLanguage, Pick, useDraft, WordCards, type Done } from '@/components/board';
import { Card, CheckRow, Field, inLang, Notice, Tag, Txt } from '@/components/ui';
import { blank, decisionProblems, filled, LIMITS, onlyIn, OUTCOME, type DecisionDraft, type Outcome, type Problem, type Words } from '@/lib/board';
import { useLoad } from '@/lib/data/provider';
import { translate, useT, type StringKey } from '@/lib/i18n';
import { useSession } from '@/lib/session';

const OUTCOMES: Outcome[] = ['approved', 'declined', 'postponed'];
const SAY: Partial<Record<Problem, StringKey>> = { words: 'board.problem.decision', long: 'board.problem.long', corrects: 'board.problem.corrects' };

type Form = { summary: Words; outcome: Outcome; fixes: boolean; number: string };
const start: Form = { summary: blank(), outcome: 'approved', fixes: false, number: '' };

/** Adds to the permanent record. An entry never changes, so a mistake is fixed by a new entry. */
export default function DecisionPage() {
  const { t } = useT();
  const { isBoard } = useSession();
  return isBoard ? <DecisionForm /> : <BoardOnly title={t('board.decisionNew')} />;
}

function DecisionForm() {
  const { t, tl } = useT();
  const { repo } = useSession();
  const entries = useLoad((r) => r.listDecisions()) ?? [];
  const { draft: form, kept, change, forget } = useDraft<Form>('decision', start, true);
  const draft: DecisionDraft = { summary: form.summary, outcome: form.outcome, corrects: form.fixes ? Number(form.number.trim() || NaN) : undefined };
  const only = onlyIn(form.summary);
  const old = draft.corrects ? entries[draft.corrects - 1] : undefined;

  const post = async (): Promise<Done> => {
    const index = await repo.board.addDecision(draft);
    forget();
    return { title: 'board.decisionAdded', body: 'board.decisionAddedBody', vars: { index }, see: 'board.seeRecord', href: '/decisions' };
  };

  return (
    <BoardForm
      title={t('board.decisionNew')}
      problems={() => decisionProblems(draft, entries.length).map((p) => SAY[p] ?? 'board.failedTitle')}
      postIcon={Gavel}
      postLabel={t('board.addToRecord')}
      post={post}
      fields={
        <>
          {kept ? <KeptWords onStartOver={() => forget(true)} /> : null}
          <Txt tone="secondary">{t('board.bothHint')}</Txt>
          <WordCards boxes={[{ label: t('board.whatDecided'), hint: t('board.whatDecidedHint'), value: form.summary, onChange: (words) => change({ summary: words }), most: LIMITS.decision, tall: 110 }]} />
          <Pick label={t('board.result')} value={form.outcome} onChange={(outcome) => change({ outcome })} options={OUTCOMES.map((o) => ({ value: o, label: tl(OUTCOME[o]) }))} />
          <CheckRow label={t('board.corrects')} hint={t('board.correctsHint')} checked={form.fixes} onChange={(fixes) => change({ fixes })} />
          {form.fixes ? <Field label={t('board.correctsNumber')} value={form.number} onChangeText={(number) => change({ number })} inputMode="numeric" maxLength={5} /> : null}
          {old ? (
            <Card tone="soft">
              <Txt variant="small">{t('decisions.entry', { index: old.index + 1 })}</Txt>
              <Txt>{tl(old.content.summary)}</Txt>
            </Card>
          ) : null}
        </>
      }
      preview={
        <>
          <BothReaders>
            {(lang) => (
              <Card>
                <Txt variant="small" tone="secondary">
                  {translate(lang, 'decisions.entry', { index: entries.length + 1 })}
                </Txt>
                <Txt variant="lead" {...inLang(only ?? lang)}>
                  {filled(draft.summary)[lang]}
                </Txt>
                <Tag tone={draft.outcome === 'approved' ? 'good' : 'neutral'} label={OUTCOME[draft.outcome][lang]} />
                {draft.corrects ? <Tag tone="notice" label={translate(lang, 'decisions.fixes', { index: draft.corrects })} /> : null}
                {only && only !== lang ? <Tag tone="notice" label={translate(lang, `common.onlyIn.${only}`)} /> : null}
              </Card>
            )}
          </BothReaders>
          <MissingLanguage only={only} />
          <Notice tone="urgent" icon={TriangleAlert} title={t('board.permanentTitle')} body={t('board.permanentBody')} />
        </>
      }
    />
  );
}
