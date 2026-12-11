// Turn a plan task into an activity, and render task rows.
import { post } from './api.js';
import { html, icon, toast, SKILL_COLORS, cap } from './ui.js';
import { navigate } from './app.js';

export async function launchTask(t) {
  const r = t.ref || {};
  try {
    if (t.kind === 'practice' || t.kind === 'mini' || (t.kind === 'mock' && r.mini)) {
      const skill = r.skill || r.section || t.skill;
      const mode = t.kind === 'practice' ? (r.mode || 'learning') : 'exam';
      const res = await post('/practice/start', { skill, part: r.part, short: r.short, mode, task: r.task, micro: r.micro, taskId: t.id, kind: t.kind === 'practice' ? 'practice' : 'mini', timed: mode === 'exam' });
      return navigate(`#/attempt/${res.attempt.id}`);
    }
    if (t.kind === 'mock') {
      if (r.assessmentId) return navigate(`#/assessment/${r.assessmentId}?section=${r.section}`);
      const res = await post('/assessments', { kind: 'mock', variant: 'full', taskId: t.id });
      return navigate(`#/assessment/${res.id}?section=${r.section}`);
    }
    if (t.kind === 'lesson') return navigate(`#/lesson/${r.id}?task=${t.id}`);
    if (t.kind === 'grammar') return navigate(`#/grammar/${r.id}?task=${t.id}`);
    if (t.kind === 'vocab') return navigate(`#/vocabulary?task=${t.id}&count=${r.count || 10}`);
    if (t.kind === 'mistakes') return navigate(`#/mistakes?review=1&task=${t.id}&count=${r.count || 5}`);
  } catch (e) { toast(e.message, 'bad'); }
}

const KIND_ICON = { lesson: 'lesson', grammar: 'grammar', vocab: 'vocab', mistakes: 'mistakes', mock: 'mock', mini: 'mock' };
const KIND_LABEL = { practice: 'Practice', lesson: 'Strategy lesson', grammar: 'Grammar', vocab: 'Vocabulary', mistakes: 'Review', mock: 'Mock checkpoint', mini: 'Mini-assessment' };
export function taskRow(t, { today, actions = true } = {}) {
  const ic = KIND_ICON[t.kind] || t.skill;
  const color = SKILL_COLORS[t.skill] || 'var(--accent)';
  const st = t.status;
  const badge = st === 'done' ? html`<span class="chip ok">${icon('check', 'width="12" height="12"')} Done${t.result?.band != null ? ` · ${t.result.band}` : t.result?.score != null ? ` · ${Math.round(t.result.score * 100)}%` : ''}</span>`
    : st === 'missed' ? html`<span class="chip bad">Missed</span>` : st === 'skipped' ? html`<span class="chip">Skipped</span>` : t.carried ? html`<span class="chip warn">Catch-up</span>` : '';
  const canStart = actions && st !== 'done' && st !== 'skipped' && (!today || t.date <= today);
  return html`<div class="task ${st}" data-task="${t.id}">
    <div class="ticon" style="--c:${color}">${icon(ic)}</div>
    <div class="tmain"><div class="ttitle">${t.title}</div><div class="small muted">${KIND_LABEL[t.kind] || cap(t.kind)} · ${t.minutes} min${t.ref?.extended ? ' · longer than your usual daily time' : ''}${t.pinned ? ' · moved by you' : ''}</div></div>
    ${badge}
    ${canStart ? html`<button class="btn sm" data-start="${t.id}">${st === 'missed' ? 'Do now' : 'Start'}</button>` : ''}
    ${actions && st !== 'done' ? html`<button class="icon-btn" style="width:32px;height:32px" data-menu="${t.id}" aria-label="More options for ${t.title}">${icon('more')}</button>` : ''}
  </div>`;
}
