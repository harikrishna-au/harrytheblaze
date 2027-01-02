import { Link, useParams } from "react-router-dom";
import { Check, Lock, Search } from "lucide-react";
import { GENERAL, SKILLS, SKILL_IDS, roundSkills, type SkillId } from "@/lib/companies";
import { CODING_TOPICS, FREE_COUNT, TOTAL_PROBLEMS } from "@/pages/coding-questions/data";
import { SE_PRICE } from "@/lib/sePremium";
import { SceneArt, SkillArt } from "../Art";
import { SHORT_LABEL, FREE_EXTRAS, FULL_ITEMS, fullItemsFor } from "../data";
import { mockSkills, perSection } from "../mockTest";
import { HABITS, findQuestion, nextSet, setsFor } from "../sets";
import { dayPlan } from "../drive";
import { Icon3d, skillArt } from "../Icon3d";
import { opensCoding, targetCompany, useStudy } from "../store";
import { usePasses } from "../pricing";
import { Page, PageHeader, RowLink, ScoreBar, SkillTile, niceDate, openSiteSearch } from "../ui";
import { ReasoningBasics } from "../Basics";
import { DailyQuestion } from "../Daily";
import { ContinueCard } from "../HomeCards";
import { NotFound } from "./Account";

const isSkillId = (value: string | undefined): value is SkillId =>
  Boolean(value && (SKILL_IDS as readonly string[]).includes(value));

export function PracticeList() {
  const state = useStudy();
  const company = targetCompany(state);
  const passes = usePasses();
  const solvedCount = state.solved.length + state.lab.length;

  // Only what this company tests. General has all six.
  const ordered = company
    ? roundSkills(company).sort(
        (a, b) =>
          (company.weight[b] ?? 1) - (company.weight[a] ?? 1) ||
          SKILL_IDS.indexOf(a) - SKILL_IDS.indexOf(b),
      )
    : SKILL_IDS;
  // The same skill Guruji has for today, so the two never disagree.
  const share = (id: SkillId) => {
    const x = state.scores[id];
    return x && x.total ? x.right / x.total : -1;
  };
  const today = company && dayPlan(company, state, null).steps.find((x) => x.id === "skill");
  const weakest =
    today && !today.done && today.skill
      ? today.skill
      : [...ordered].sort((a, b) => share(a) - share(b))[0];
  const setCount = ordered.flatMap(setsFor).length;
  const next = nextSet(weakest, state.sets, !!state.pass);

  return (
    <Page title="Practice" wide>
      <PageHeader
        art={<SceneArt scene="practice" />}
        tone="practice"
        title="Practice"
        sub={`${setCount * 5} questions in ${setCount} short sets, each answer explained. Five questions take about five minutes.`}
      />

      <button type="button" className="pr-search" onClick={openSiteSearch}>
        <Search aria-hidden="true" /> Search practice, questions and pages
      </button>

      <ContinueCard />

      {company && mockSkills(company).length > 0 && (
        <Link to={`/mock/${company.id}`} className="st-hub-card">
          <Icon3d name="mock" size={60} />
          <span className="st-row-main">
            <span className="st-row-t">
              {company === GENERAL ? "Timed mock test" : `Timed mock for ${company.name}`}
            </span>
            <span className="st-small">
              {state.mocks[company.id]
                ? `Last time: ${state.mocks[company.id].right} of ${state.mocks[company.id].total}`
                : `${mockSkills(company).length * perSection(!!state.pass)} questions against the clock, scored by section`}
            </span>
          </span>
        </Link>
      )}

      <ul className="st-quick" data-guru="quick">
        <li>
          <Link to={`/practice/${weakest}/start?set=${next.id}`} className="st-quick-card">
            <Icon3d name={skillArt(weakest)} size={60} />
            <span className="st-row-main">
              <span className="st-row-t">Your next set</span>
              <span className="st-small">
                {SHORT_LABEL[weakest]}: {next.title}
              </span>
            </span>
          </Link>
        </li>
        <li>
          <Link to="/mistakes" className="st-quick-card">
            <Icon3d name="mistakes" size={60} />
            <span className="st-row-main">
              <span className="st-row-t">Mistakes notebook</span>
              <span className="st-small">
                {state.missed.length
                  ? `${state.missed.length} to put right`
                  : "Nothing to put right"}
              </span>
            </span>
          </Link>
        </li>
        <li>
          <Link to={`/check${company ? `?company=${company.id}` : ""}`} className="st-quick-card">
            <Icon3d name="check" size={60} />
            <span className="st-row-main">
              <span className="st-row-t">Readiness check</span>
              <span className="st-small">
                {state.ratings ? "Retake it and see what moved" : "10 questions, 5 minutes"}
              </span>
            </span>
          </Link>
        </li>
      </ul>

      <section aria-labelledby="skills-h" data-guru="skills">
        <div className="st-split">
          <h2 id="skills-h">
            {company && company !== GENERAL ? `What ${company.name} tests` : "The six skills"}
          </h2>
          {company && company !== GENERAL && <span className="st-small">Heaviest first</span>}
        </div>
        <ul className="st-art-grid">
          {ordered.map((id) => {
            const score = state.scores[id];
            return (
              <li key={id}>
                <Link to={`/practice/${id}`} className="st-art-card">
                  <SkillArt skill={id} />
                  <span className="st-art-body">
                    <span className="st-art-name">{SKILLS[id].label}</span>
                    <span className="st-art-desc">{SKILLS[id].prompt}</span>
                    <span className="st-art-foot">
                      <span className="st-split">
                        <span>
                          {score
                            ? `Last score ${score.right} of ${score.total}`
                            : id === "coding" && solvedCount > 0
                              ? `${solvedCount} solved`
                              : "Not started"}
                        </span>
                        <span>
                          {setsFor(id).filter((x) => state.sets[x.id]).length} of{" "}
                          {setsFor(id).length} sets
                        </span>
                      </span>
                      <ScoreBar
                        value={score ? score.right : null}
                        max={score ? score.total : 5}
                        label={
                          score
                            ? `${SKILLS[id].label}: ${score.right} of ${score.total}`
                            : `${SKILLS[id].label}: not started`
                        }
                      />
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <DailyQuestion skills={ordered} />

      <section aria-labelledby="full-list-h" data-guru="full">
        <div className="st-split">
          <h2 id="full-list-h">Full rounds{company ? ` for ${company.name}` : ""}</h2>
          {!state.pass && (
            <Link to="/pass" className="st-action-link">
              From ₹{passes.drive.price}
            </Link>
          )}
        </div>
        <ul className="st-list">
          {company?.id === "infosys" && (
            <li>
              <RowLink
                to="/playbook"
                lead={<Icon3d name="guide" size={52} />}
                title="Infosys SE Playbook and timed mock"
                sub="86 solved questions and a full 54-question mock."
                end={state.pass || state.infy ? "Open" : `₹${SE_PRICE}`}
              />
            </li>
          )}
          {FULL_ITEMS.filter(
            (x) => (!x.company || x.company === company?.id) && ordered.includes(x.skill),
          ).map((x) => (
            <li key={x.id}>
              <RowLink
                to={state.pass || (x.id === "coding" && state.infy) ? x.to : `/full/${x.id}`}
                lead={<Icon3d name={skillArt(x.skill)} size={52} />}
                title={x.name}
                sub={x.what}
                end={state.pass || (x.id === "coding" && state.infy) ? "Open" : "With a pass"}
              />
            </li>
          ))}
        </ul>
      </section>
    </Page>
  );
}

export function PracticeSkill() {
  const passes = usePasses();
  const { skill } = useParams();
  const state = useStudy();

  if (!isSkillId(skill)) return <NotFound />;

  const meta = SKILLS[skill];
  const company = targetCompany(state);
  const score = state.scores[skill];
  const sets = setsFor(skill);
  const missed = state.missed.filter((id) => findQuestion(id)?.skill === skill).length;
  const paidItems = fullItemsFor(skill, state.company);
  const hasPass = Boolean(state.pass);
  const allCoding = opensCoding(state);
  const opens = (id: string) => hasPass || (id === "coding" && allCoding);
  const companyRounds = company
    ? company.rounds.filter((round) => round.skills.includes(skill))
    : [];
  const codingLink = company ? `/coding-questions?company=${company.id}` : "/coding-questions";
  const openCodingCount = allCoding ? TOTAL_PROBLEMS : FREE_COUNT;
  const next = nextSet(skill, state.sets, hasPass);

  const mainContent = (
    <>
      {skill === "reasoning" && (
        <ReasoningBasics open={!!score && score.right / Math.max(1, score.total) < 0.6} />
      )}
      <section aria-labelledby="sets-h" data-guru="sets">
        <div className="st-split">
          <h2 id="sets-h">Practice sets</h2>
          <span className="st-small">
            {score
              ? `Last score ${score.right} of ${score.total}, ${niceDate(score.at)}`
              : "5 questions each"}
          </span>
        </div>
        <ol className="st-sets">
          {sets.map((x, i) => {
            const done = state.sets[x.id];
            const open = x.free || hasPass;
            const isNext = x.id === next.id;
            return (
              <li key={x.id} className={isNext ? "next" : undefined}>
                <span className={`st-set-n${done ? " done" : ""}`} aria-hidden="true">
                  {done ? <Check /> : open ? i + 1 : <Lock />}
                </span>
                <div className="st-tight">
                  <h3>{x.title}</h3>
                  <p className="st-small">{x.what}</p>
                  {done && (
                    <p className="st-small">
                      <strong>
                        {done.right} of {done.total}
                      </strong>{" "}
                      on {niceDate(done.at)}
                    </p>
                  )}
                </div>
                {open ? (
                  <Link
                    to={`/practice/${skill}/start?set=${x.id}`}
                    className={`st-btn${isNext ? " main" : ""}`}
                    aria-label={`${done ? "Again" : isNext ? "Start practice" : "Start"}: ${x.title}`}
                  >
                    {done ? "Again" : isNext ? "Start practice" : "Start"}
                  </Link>
                ) : (
                  <Link
                    to={`/pass?return_to=${encodeURIComponent(`/practice/${skill}`)}`}
                    className="st-tag lock"
                    aria-label={`With a pass: ${x.title}`}
                  >
                    With a pass
                  </Link>
                )}
              </li>
            );
          })}
        </ol>
      </section>

      {skill === "coding" && (
        <section aria-labelledby="coding-list-h">
          <h2 id="coding-list-h">Coding questions by topic</h2>
          <ul className="st-list">
            <li>
              <RowLink
                to={codingLink}
                lead={<SkillTile skill="coding" size="sm" />}
                title="Browse coding questions"
                sub={
                  allCoding
                    ? `${TOTAL_PROBLEMS} questions across ${CODING_TOPICS.length} topics, linked to public problem pages.`
                    : `${FREE_COUNT} free questions across ${CODING_TOPICS.length} topics. A pass opens all ${TOTAL_PROBLEMS}.`
                }
                end={
                  state.solved.length > 0
                    ? `${state.solved.length} solved`
                    : `${openCodingCount} open`
                }
              />
            </li>
          </ul>
        </section>
      )}

      {FREE_EXTRAS[skill] && (
        <section aria-labelledby="extra-h">
          <h2 id="extra-h">Also free</h2>
          <ul className="st-list">
            {FREE_EXTRAS[skill].map((x) => (
              <li key={x.to}>
                <RowLink
                  to={x.to}
                  lead={<SkillTile skill={skill} size="sm" />}
                  title={x.name}
                  sub={x.what}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {company?.id === "infosys" && (skill === "aptitude" || skill === "reasoning") && (
        <section aria-labelledby="se-h">
          <h2 id="se-h">For the Infosys SE test</h2>
          <ul className="st-list">
            <li>
              <RowLink
                to="/playbook"
                lead={<SkillTile skill={skill} size="sm" />}
                title="Infosys SE Playbook and timed mock"
                sub="86 solved questions and a full 54-question mock."
                end={hasPass || state.infy ? "Included" : `₹${SE_PRICE}`}
              />
            </li>
          </ul>
        </section>
      )}

      {paidItems.length > 0 && (
        <section aria-labelledby="paid-h">
          <h2 id="paid-h">{hasPass ? "Full practice" : "With a pass"}</h2>
          <ul className="st-list">
            {paidItems.map((item) => (
              <li key={item.id}>
                <RowLink
                  to={opens(item.id) ? item.to : `/full/${item.id}`}
                  lead={<SkillTile skill={item.skill} size="sm" />}
                  title={item.name}
                  sub={item.what}
                  end={opens(item.id) ? "Included" : `From ₹${passes.drive.price}`}
                />
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );

  return (
    <Page title={SHORT_LABEL[skill]} wide>
      <PageHeader
        back={{ to: "/practice", label: "Practice" }}
        art={<SkillArt skill={skill} />}
        tone={skill}
        title={meta.label}
        sub={meta.prompt}
      />

      <div className="st-cols">
        <div className="st-col-main">{mainContent}</div>
        <aside className="st-col-side">
          {missed > 0 && (
            <Link to={`/mistakes/start?skill=${skill}`} className="st-nudge">
              <span className="st-nudge-n" aria-hidden="true">
                {missed}
              </span>
              <span className="st-row-main">
                <span className="st-row-t">Put your mistakes right</span>
                <span className="st-small">
                  {missed} {missed === 1 ? "question" : "questions"} from{" "}
                  {SHORT_LABEL[skill].toLowerCase()}
                </span>
              </span>
            </Link>
          )}
          <section className="st-card quiet" aria-labelledby="habits-h">
            <h2 id="habits-h">Three habits that help</h2>
            <ol className="st-steps">
              {HABITS[skill].map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ol>
          </section>
          {company && companyRounds.length > 0 && (
            <section className="st-card quiet" aria-labelledby="rounds-h">
              <h2 id="rounds-h">Where {company.name} tests this</h2>
              <ol className="st-rounds">
                {companyRounds.map((round) => (
                  <li key={round.name} className="st-round">
                    <div className="st-round-rail" aria-hidden="true">
                      <span className="st-round-num">{company.rounds.indexOf(round) + 1}</span>
                    </div>
                    <div className="st-tight">
                      <p>
                        <strong>{round.name}</strong>
                      </p>
                      <p className="st-small">{round.what}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </aside>
      </div>
    </Page>
  );
}
