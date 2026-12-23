import type { Play } from './play.ts';
import { CHATTER, hint, QUESTS, type Line, type Quest } from '../data/quests.ts';
import { hasAll, takeAll, trusted, EVACUATE, type State } from './state.ts';
import { ITEMS, TOOLS } from '../data/items.ts';
import { REFUGES } from '../world/mapgen.ts';
import { TIDES } from '../data/tides.ts';
import { Choice, type Option } from '../ui/dialog.ts';
import { openKitchen, openRelics, openSell, openShop } from '../ui/screens.ts';

export const isDone = (s: State, q: Quest) => (q.need ? hasAll(s.store, q.need) : true) && (q.done ? q.done(s) : true);
export const isOffered = (s: State, q: Quest) =>
  !s.quests[q.id] && s.day >= q.from && s.day < 28 && (q.after ?? []).every((a) => s.quests[a] === 'done') && (!q.if || q.if(s));
export const ready = (s: State, who: string) => QUESTS.find((q) => q.npc === who && s.quests[q.id] === 'active' && isDone(s, q));
export const offer = (s: State, who: string) => QUESTS.find((q) => q.npc === who && isOffered(s, q));

export function marker(g: Play, who: string): string {
  return ready(g.S, who) ? '✓' : offer(g.S, who) ? '!' : '';
}

/** Récompense une quête et la clôt. */
export function complete(s: State, q: Quest): string[] {
  const out: string[] = [];
  if (q.need) takeAll(s.store, q.need);
  s.quests[q.id] = 'done';
  if (q.sols) {
    s.sols += q.sols;
    s.stats.earned += q.sols;
    out.push(`+${q.sols} sols`);
  }
  if (q.tool && !s.tools.includes(q.tool)) {
    s.tools.push(q.tool);
    out.push('Reçu : ' + (TOOLS.find((t) => t.id === q.tool)?.name ?? { lanterne: 'Lanterne', casque: 'Casque de scaphandre' }[q.tool] ?? q.tool));
  }
  if (q.up && !s.ups.includes(q.up)) {
    s.ups.push(q.up);
    out.push({ conque2: 'Conque affinée', filet2: 'Grande épuisette' }[q.up] ?? q.up);
  }
  if (q.flag) s.flags[q.flag] = 1;
  return out;
}

export function progress(s: State, q: Quest): string {
  if (q.need) return Object.entries(q.need).map(([k, n]) => `${ITEMS[k].name} ${Math.min(n, s.store[k] ?? 0)}/${n}`).join(' · ');
  return q.progress ? q.progress(s) : isDone(s, q) ? 'Prêt : retourne voir' : '';
}

export function talk(g: Play, who: string) {
  const { S, app } = g;
  const menu = () => services(g, who);
  const done = ready(S, who);
  if (done) {
    const got = complete(S, done);
    app.sound.sfx('quete');
    g.say([...done.finish, ...(got.length ? [{ text: `« ${done.title} » accomplie.\n${got.join(' · ')}` } as Line] : [])], () => {
      if (ready(S, who) || offer(S, who)) talk(g, who);
      else menu();
    });
    return app.save();
  }
  const q = offer(S, who);
  if (q) {
    S.quests[q.id] = 'active';
    if (q.gift?.tool && !S.tools.includes(q.gift.tool)) S.tools.push(q.gift.tool);
    app.save();
    return g.say(q.offer, () => {
      if (ready(S, who)) return talk(g, who);
      g.toast(`Nouvel objectif : ${q.goal}`);
      menu();
    });
  }
  const key = `mot_${who}`, l = CHATTER[who];
  const now = l.find((c) => c.when && S.day >= c.when[0] && S.day <= c.when[1]);
  const any = l.filter((c) => !c.when), n = S.flags[key] ?? 0;
  const seen = `jour_${who}` , first = S.flags[seen] !== S.day;
  S.flags[seen] = S.day;
  if (now && first) return g.say([{ who, text: now.text }], menu);
  S.flags[key] = n + 1;
  g.say([{ who, text: any[n % any.length].text }], menu);
}

function services(g: Play, who: string) {
  const { S, app } = g, o: Option[] = [];
  const back = () => services(g, who);
  if (who === 'corentine') {
    o.push({ label: 'Vendre la pêche', act: () => openSell(g, back) });
    if (S.flags.cuisine) o.push({ label: S.meal ? 'Tu as déjà mangé' : 'Commander un repas', off: !!S.meal, act: () => openKitchen(g, back) });
  } else if (who === 'bran') o.push({ label: 'Voir l’atelier', act: () => openShop(g, back) });
  else if (who === 'aurelie') o.push({ label: 'Regarder le cabinet', right: `${S.relics.length}/30`, act: () => openRelics(g, back) });
  else if (who === 'gwenole' && S.day < 28) o.push({ label: 'Que devrais-je faire ?', act: () => g.say([{ who, text: hint(S) }]) }, { label: 'Et la mer, demain ?', off: S.day >= 27, act: () => { const d = TIDES[S.day]; g.say([{ who, text: `« ${d.title} ». ${d.note}` }]); } });
  else if (who === 'josse') {
    if (S.day === 28 && !S.flags.evac) {
      const ok = trusted(S) >= EVACUATE;
      o.push({
        label: 'Faire embarquer le village', act: () => {
          if (ok) {
            S.flags.evac = 1;
            app.save();
            app.sound.sfx('quete');
            g.say([{ who, text: 'Ils viennent. Tous. Même Anselme, avec sa chaise.' }, { who, text: 'On t’attendra au large aussi longtemps que la mer nous laissera. Va sonner.' }]);
          } else g.say([{ who, text: `Ils ne viendront pas. Il aurait fallu qu’ils te croient. ${trusted(S)} sur ${EVACUATE}, c’est pas assez.` }]);
        },
      });
    }
    if (S.flags.barque) REFUGES.forEach((r, n) => {
      if (S.refuges[n]) o.push({ label: `Partir du ${r.name}`, act: () => boat(g, n) });
    });
  }
  if (!o.length) return;
  o.push({ label: 'Au revoir', act: () => {} });
  app.push(new Choice(app, { corentine: 'L’auberge', bran: 'La forge', aurelie: 'Le Muséum', gwenole: 'Le phare', josse: 'La barque' }[who] ?? '', o, who));
}
function boat(g: Play, n: number) {
  const r = REFUGES[n], low = TIDES[g.S.day - 1].low, h = g.t.base[r.y * 160 + r.x];
  if (h < low + 4) return g.say([{ who: 'josse', text: 'Pas aujourd’hui. La mer ne découvrira pas jusque-là, tu resterais perchée toute la journée.' }]);
  g.app.push(new Choice(g.app, `Marée ${g.S.day} — ${r.name}`, [
    { label: 'Embarquer', act: () => g.depart(n) },
    { label: 'Pas encore', act: () => {} },
  ]));
}
