import { art, type Sprite, Surface } from './surface.ts';
import { INK } from './palette.ts';

/** Icônes 10×10 dessinées à la main ; le contour est ajouté au chargement. */
const A: Record<string, string> = {
  // Ressources
  bois: '........../.......zA./.....zzAA./....zAAz../..zzAAz.../.zAAAzyA../zAAzzy..../yzzy.zA.../.yy......./..........',
  corde: '../...cccc.../..cbbbbc../.cb.cc.bc./.cbc..cbc./.cb.cc.bb./.bcb..bc.c/..bccccb.c/...bbbb.cb/..........',
  laiton: '........../..tttt..../.tussst.../.ts..st.../.ts..sttt./.tssstsst./..tttts.st/....tss.st/.....tsst./......tt..',
  huile: '..yy....../..zz....../..66....../.5665...../.5kk5...../5klll5..../5kmll5..../5kmll5..../5klll5..../.5555.....',
  // Coquillages et bêtes
  coque: '........../..cddc..../.cdbdbdc../cdbdbdbdc./cbdbdbdbc./cdbdbdbdc./.cbdbdbc../..cbbbc.../...aa...../..........',
  palourde: '........../...GHHG.../.GHIIHHG../GHIHHGHHG./GHHGHHGHF./GHGHHGHHF./.GHHGHHF../..FGGFF.../........../..........',
  couteau: '........dc/.......dcb/......dcb./.....dcb../....dcb.../...dcb..../..dcb...../.dcb....../Ecb......./Db........',
  bigorneau: '........../....23..../...2342.../..234532../.23453532./.2435342../.234532.../..2332a.../...22bb.../..........',
  moule: '........../......12../....1235../..123453../.1234532../.234532.../.33321..../..11....../........../..........',
  patelle: '........../....fg..../...fgcf.../..fcgfgf../..gfcgfe../.fgcfgcfe./.fcgfgfce./.eeffeffe./..eeeeee../..........',
  crevette: '......x.x./.....x.x../..xLLx..../.xLxLLx.../xLxLxL0.../xLx.xxx.../xLx..x.x../.xLx....../..xxL...../..L.L.....',
  crabevert: 'i........i/ii......ii/i.i.00.i.i/.iijjjjii./..ijijij../.iijjjjii./i.ijjjji.i/i..iiii..i/.i......i./..........',
  etoile: '....w...../....xw..../...wxw..../wwwwxxwww./.wxxxxxww./..wxxxw.../..wxwxw.../.wxw.wxw../.ww...ww../..........',
  huitre: '........../...fggf.../..fg7gef../.fg777gfe./.fg7576ge./fg7775gfe./feg777gfe./.fegggfe../..eeeee.../..........',
  oursin: 'J..K..J.../.J.KJ.J.K./..JKKKJJ../J.KKLKKJ../.JKLKKKKJJ/KKKKKJKJ../.JKKJKKJ.K/..JKKKJJ../.K.J.J..K./...J..K...',
  lancon: '........../.......qq./.....qpq.q/....qpq.../...qpq..../..qpq...../.qpq....../qpq......./q0......../..........',
  etrille: 'M........M/vN......Nv/v.w.xx.w.v/.wwNwwNww./..wwwwww../.wwxwwxww./w.wwwwww.w/w..wwww..w/.N......N./..........',
  ormeau: '........../...wxxw.../..wxLpxw../.wxpqLpxw./.xLqpqLxw./.xpLqpLxv./.wxpLpxwv./..wxxxwv../...vvvv.../..........',
  hippocampe: '...tt...../..tuut..../..t0uts.../.ss.tts.../....uts.../...tuss.../...tuts.../....tss.../..s.ts..../...ss.....',
  tourteau: '........../.0x....x0./.xx....xx./..xwwwwx../.xwxxxxwx./xwxxwxxxwx/xwwxxxxwwx/.vwwwwwwv./v.vvvvvv.v/..........',
  seiche: '...AA...../..AzAA..../.AzAAzA.../.AAzAAz.../.zAAzAA.../.AzAAAz.../..A0A0..../..AAAA..../.A.AA.A.../A..A.A..A.',
  poulpe: '...xxx..../..xLxxx.../..xxxxw.../..x0x0w.../..xxxxw.../.xxxxxww../x.x.xw.w../x.xx.w.ww./.x..x.w..w/..x..w....',
  homard: 'n.o..o.n../oo.o.o.oo./.oo.0.oo../..oopoo.../...opo..../..oopoo.../...opo..../..oopoo.../...ooo..../..o.o.o...',
  meduse: '........../...qqqq.../..qpNNpq../.qNpqqpNq./.qppNNppq./.qqqqqqqq./..p.q.p.../.p..q..p../..p..q.p../.....q....',
  verlune: '.....OOO../....O...O./..MO..N.O./.O....OP../O..OO...../O.O..O..../.O...N..../.....O..../....O...../...N......',
  anguille: '........../..IIII..../.I0..II.../......IH../.....IH.../...IH...../..IH....../..IH...I../...IHHI.../..........',
  crabelampe: 'N...PP...N/NN.POOP.NN/.N.OPPO.N./.NFFOOFFN./..FGGGGF../.FFGNNGFF./F.FGGGGF.F/F..FFFF..F/.F......F./..........',
  carpe: '........../...ttt..../..tuutt..s/.tuuttts.t/t0uutwtstt/tuuttwttts/.tuuttts.t/..ssttt..s/...sss..../..........',
  // Outils
  pelle: '........yA/.......zAy/......zA../.....zA.../....zA..../.4.zA...../.565....../56665...../5665....../.55.......',
  epuisette: '..6666..../.6....6.../6.5.5..6../6..5.5.6../6.5.5..6../.6....6.../..6666z.../......zA../.......zA./........zA',
  conque: '........../...xLL..../..xLcdL.../.xLcdcdLL./.LcdcLccdL/.LddLJJLdL/..LcLJJKL./...LLKKL../....LL..../..........',
  pompe: '......xx../..mm.x..../..ll.x..../.mmmmm..../.mllll..../.ml77lkk../.ml70l.k../.mllll..../.kkkkk..../..........',
  lanterne: '...55...../..5..5..../..3333..../.3uuuu3.../.3uttu3.../.3uttu3.../.3uuuu3.../..3333..../..3333..../..........',
  casque: '...mmmm.../..mlkklm../.ml5665lm./.mk6pp6km./.mk6qp6km./.ml5665lm./..mlkklm../.mmmmmmmm./.lkkkkkkl./..........',
  hotte: '.zAzAzAz../.yzyzyzy../.zAzAzAz../.yzyzyzy../..zAzAz.../..yzyzy.../..zAzAz.../..yzyzy.../...zAz..../..........',
  bottes: '........../..ww..ww../..wx..wx../..wx..wx../..wx..wx../..wxx.wxx./..wwwxwwwx/..vvvvvvvv/........../..........',
  vareuse: '........../..oo33oo../.ooo33ooo./.oooooooo./oo.oppo.oo/oo.oooo.oo/...oppo.../...oooo.../...oooo.../..........',
  liege: '........../.AA.AA.AA./.zA.zA.zA./cccccccccc/.zA.zA.zA./.zz.zz.zz./..c....c../...cccc.../........../..........',
  bouteille: '....zz..../....zz..../....pp..../...pqqp.../...pcco.../...pdco.../...pcdo.../...pdco.../...pcco.../...oooo...',
  reveil: '........../...tttt.../..tu..tt../..t....t../..tt..tt../...tttt.../........../........../........../..........',
  battant: '....55..../....56..../....56..../....56..../....55..../...3553.../..356653../..356553../...3553.../....33....',
};
/** Reliques, dans l'ordre de data/relics.ts. */
const R: string[] = [
  '........../..4444..../.4....4.../.4....4.../.455554.../.4.66.4.../..4664..../..4664..../...44...../..........', // cadenas
  '........../...HIIH.../..HI..IH../..I0..0I../..I....I../..HI..IH../...HIIH.../....GG..../........../..........', // bouton de nacre
  '........../......LL../.....LDDL./.....DDDD./....JLDDL./...JKKLL../..JKKKK.../..JKKK..../..DD.DD.../..........', // poupée
  '.55......./5..5....../5..5....../.55......./..5......./...5....../....5...../.....55.../.....5.5../......5...', // clé
  '........../.tt..tt.../.tu..tu.../.ts..ts.../.tts.tts../.ttstttts./..ttttts../...tstt.../........../..........', // boucle
  '...GG...../..GHHG..../..GHHG..../...GG...../...GG...../...GG...../...GG...../...GG...../...GG...../....G.....', // cuillère d'étain
  'yyyyyyyyy./yAAAAAAAy./yA0A00A0y./yAAAAAAAy./yA00A0AAy./yAAAAAAAy./yyyyyyyyy./........../........../..........', // planchette
  '........../...tttt.../..tu66ut../.tu6w66ut./.t666w66t./.t6660.6t./.tu6066ut./..tu66ut../...tttt.../..........', // boussole
  '........../.zz......./.zAz....../.zAz....../..zAzzzz../..yzzzAAz./...yyyyzz./........../........../..........', // pipe
  '..tttttt../..tu77ut../..t7337t../..t7337t../..t3333t../..tu33ut../..tttttt../........../........../..........', // médaillon
  '........../...ffff.../..fggggf../.fg....gf./.fg....gf./.fg....gf./..f....f../..ff..ff../........../..........', // fer à cheval
  '..IIII..../.IIIIII.../.I0II0I.../.IIIIII.../..I00I..../..IIII..../...KK...../..KKKK..../........../..........', // masque
  '.HHHHHHH../.HG.G.GH../.H.G.G.H../.HG.G.GH../.H.G.G.H../.HHHHHHH../..H...H.../.HH...HH../........../..........', // peigne/nasse
  '....t...../...tut..../..ttttt.../...sss..../....s...../....s...../...sss..../..sssss.../........../..........', // chandelier
  '........../.HHHHHHHH./.HoHHooHH./.HHooHHoH./.HooHHooH./.HHHooHHH./.HHHHHHHH./........../........../..........', // carreau
  '........../..xxxx..../.x....x.../.x.cc.x.../.xcddcx.../..xddx..../...xx...../...xx...../..xxxx..../..........', // sablier
  '........../..vwwwwv../.vwxxxxwv./.vwxttxwv./.vwxttxwv./.vwxxxxwv./..vwwwwv../........../........../..........', // sceau
  '.4......4./.54....45./..54..45../...5445.../....55..../...5445.../..54..45../.ww....ww./.w.w..w.w./..w....w..', // ciseaux
  '........../....I...../...IGI..../..IG.GI.../..G...G.../..IG.GI.../...IGI..../....I...../....c...../....c.....', // pendule
  '........../yzzzzzzy../zddddddz../zd2d22dz../zddddddz../zd22d2dz../zddddddz../yzzzzzzy../........../..........', // registre
  '...55...../..5665..../.56..65.../.5....5.../.56..65.../..5665..../...55...../...55...../..5555..../..........', // miroir
  '........../t...t...t./tt.ttt.tt./tuttuttut./tttttttts./.sssssss../.tuLtLut../.sssssss../........../..........', // couronne
  '........../..HHHH..../.HIIIIH.../.HIOOIH.../.HIOPIH.../.HIIIIH.../..HHHH..../...FF...../..FFFF..../..........', // lampe d'Ys
  '........../......qq../....qqpp../..qqpp..../.qpp....../qp......../p.IIII..../..IGGI..../..IIII..../..........', // plume
  '..o......./..oo....../..oqo...../..oqqo..../..oqqqo.../..oooooo../yzzzzzzzzy/.yzzzzzzy./..yyyyyy../..........', // bateau jouet
  '........../..HHHHHH../.HGHHHHGH./.HHG..GHH./.HH.PP.HH./.HHG..GHH./.HGHHHHGH./..HHHHHH../........../..........', // rosace
  '.WXXY...../.WXXY...../.WX0Y...../.WXXY...../.WX0Y...../.WXXY...../.WX0Y...../.WXXY...../.WWXY...../..........', // flûte
  '........../..IIIIII../.IIKIIKII./.IKKKKKKI./.IKKKKKKI./.IIKKKKII./..IIKKII../...IIII.../........../..........', // coeur brodé
  '...yyyy.../..yzzzzy../..z3333z../..z3553z../..z3553z../..z3333z../..yzzzzy../..yyyyyy../........../..........', // horloge
  '........../.......6../......66../..II.66.../.IIII6..../.II0II..../.IIIII..../..III...../........../..........', // perle/crochet
];
const cache = new Map<string, Sprite>();
export function icon(id: string): Sprite {
  let s = cache.get(id);
  if (!s) {
    const src = id.startsWith('relique') ? R[Number(id.slice(7))] : A[id];
    if (!src) throw new Error('Icône inconnue : ' + id);
    s = art(src.split('/').map((r) => (r === '..' ? '..........' : r)), 1).outline(INK).sprite(6, 11);
    cache.set(id, s);
  }
  return s;
}
export const RELIC_ICONS = R.length;
export const ICON_IDS = Object.keys(A);
