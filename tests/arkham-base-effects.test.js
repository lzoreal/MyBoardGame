/* 官方事件基础层：持续效果、随机揭示、封印、资产入场与替代行动 */
const path = require('path');
const root = path.join(__dirname, '..');
let pass = 0, fail = 0;
function ok(name, cond, extra) {
  if (cond) { pass++; console.log('  ok   ' + name + (extra === undefined ? '' : ' = ' + extra)); }
  else { fail++; console.log('  FAIL ' + name + (extra === undefined ? '' : ' = ' + extra)); }
}

global.window = {};
require(path.join(root, 'js', 'games', 'arkham.js'));
require(path.join(root, 'js', 'games', 'arkham-official-cards.js'));
require(path.join(root, 'js', 'games', 'arkham-official-card-effects.js'));
const E = window.ArkhamEngine;
const P = window.ArkhamCardsPack;

function fresh() {
  return E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective'] });
}
function auto(s) {
  let guard = 0;
  while (s.pendingChoice && guard++ < 10) {
    E.act(s, { type: 'choose', choice: s.pendingChoice.options[0].key }, s.pendingChoice.inv, () => 0.2);
  }
}

ok('基础层：fallback 已下降到 277 张以内', P.cardEffectAudit.fallback <= 277, P.cardEffectAudit.compiled + '/' + P.cardEffectAudit.fallback);

const randomState = fresh();
randomState.chaos = ['+1', '0', '-1', 'skull'];
const tokens = E.helpers.revealChaosTokens(randomState, 3, () => 0.2);
ok('随机揭示：一次取出指定数量的混乱标记', tokens.length === 3 && tokens.every((t) => randomState.chaos.indexOf(t) >= 0), tokens.join(','));
ok('随机揭示：符号标记识别', E.helpers.tokenSymbol('skull') && E.helpers.tokenSymbol('auto') && !E.helpers.tokenSymbol('+1'), E.helpers.tokenSymbol('skull'));

const sealState = fresh();
sealState.chaos = ['+1', '-1', '0'];
const sealed = E.helpers.sealChaosToken(sealState, '-1', { cardId: '04199', targetId: 'self' });
ok('封印：标记离开混乱袋并进入封印区', sealed && sealState.chaos.length === 2 && sealState.sealedTokens.length === 1, sealState.chaos.join(',') + ' / ' + JSON.stringify(sealState.sealedTokens));
const released = E.helpers.releaseSealedToken(sealState, { cardId: '04199', targetId: 'self' });
ok('封印：解除后回到混乱袋', released === '-1' && sealState.chaos.length === 3 && sealState.sealedTokens.length === 0, sealState.chaos.join(','));

const bonusState = fresh();
bonusState.players[0].stats.int = 2;
bonusState.chaos = ['+1'];
E.addEffect(bonusState, { kind: 'testBonus', value: 3, stat: 'int', scope: 'nextTest', consume: 'test', invId: bonusState.players[0].id });
const bonusTest = E.helpers.runTest(bonusState, 'int', 5, () => 0.2, { inv: bonusState.players[0] });
ok('持续效果：下一次智力检定 +3 并只生效一次', bonusTest === true && bonusState.effects.length === 0, bonusTest + '/' + bonusState.effects.length);

const skipState = fresh();
skipState.players[0].stats.int = 4;
skipState.chaos = ['auto'];
E.addEffect(skipState, { kind: 'skipToken', scope: 'nextTest', consume: 'test', invId: skipState.players[0].id });
const skipTest = E.helpers.runTest(skipState, 'int', 4, () => 0.2, { inv: skipState.players[0] });
ok('持续效果：下一次检定跳过混乱标记', skipTest === true && skipState.lastTest.token === 'none', skipTest + '/' + skipState.lastTest.token);

const statState = fresh();
statState.players[0].stats.int = 5;
statState.players[0].stats.combat = 2;
statState.players[0].stats.agi = 2;
statState.chaos = ['+1'];
E.addEffect(statState, { kind: 'statReplace', source: 'int', stat: 'combat', scope: 'round', invId: statState.players[0].id });
E.addEffect(statState, { kind: 'statReplace', source: 'int', stat: 'agi', scope: 'round', invId: statState.players[0].id });
const replaceTest = E.helpers.runTest(statState, 'combat', 5, () => 0.2, { inv: statState.players[0] });
ok('持续效果：心胜于物用智力替代战斗', replaceTest === true && statState.lastTest.base === 5, replaceTest + '/' + statState.lastTest.base);

const noAttack = fresh();
const na = noAttack.players[0];
const naEnemy = { id: 'na1', name: '测试攻击者', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 2, horror: 1, location: na.location, engaged: true, engagedWith: [na.id], exhausted: false };
noAttack.enemies.push(naEnemy);
E.addEffect(noAttack, { kind: 'noEnemyAttack', scope: 'round', nonEliteOnly: true, invId: na.id });
E.runEnemyPhase(noAttack);
ok('替代行动：非精英敌人不能攻击你', na.damage === 0 && na.horror === 0, na.damage + '/' + na.horror);

const redirectState = E.createInitial([], () => 0.2, { scenario: 'gathering', investigators: ['detective', 'seeker'] });
const targetA = redirectState.players[0];
const targetB = redirectState.players[1];
targetB.location = targetA.location;
const re = { id: 're1', name: '测试猎手', health: 4, maxHealth: 4, fight: 2, evade: 2, damage: 1, horror: 1, location: targetA.location, engaged: true, engagedWith: [targetB.id], exhausted: false };
redirectState.enemies.push(re);
E.addEffect(redirectState, { kind: 'redirectAttacks', scope: 'phase', once: true, invId: targetA.id });
const attackCtx = { enemy: re, target: targetB, damage: 1, horror: 1, cancel: false, redirectTo: null };
E.runHooks('enemyWouldAttack', redirectState, attackCtx);
ok('替代行动：敌人攻击改为攻击效果所有者', attackCtx.redirectTo === targetA.id && redirectState.effects.length === 0, attackCtx.redirectTo);

const assetState = fresh();
const invA = assetState.players[0];
E.registerContent({ cards: { baseGun: { id: 'baseGun', name: '基础测试枪', type: 'asset', slot: 'Hand', cost: 3, traits: '道具. 武器. 枪械', damage: 1 } } });
invA.discard.push('baseGun');
invA.resources = 1;
invA.actions = 3;
const assetPlay = E.playAssetFrom(assetState, invA, 'baseGun', { source: 'discard', discount: 2 });
ok('资产入场：从弃牌堆减费打出并占用场景', assetPlay.ok && invA.assets.indexOf('baseGun') >= 0 && invA.resources === 0 && invA.discard.indexOf('baseGun') < 0, assetPlay.ok + '/' + invA.resources);

const encState = fresh();
encState.encounter.deck = [
  { name: '顶部诡计', type: 'treachery', effect: 'none' },
  { name: '测试遭遇敌人', type: 'enemy', key: 'ghoul' }
];
const searchEnc = E.helpers.searchEncounterEnemy(encState, encState.players[0], 9, () => 0.2, { engage: true });
const spawned = encState.enemies[encState.enemies.length - 1];
ok('替代行动：从遭遇牌库检索敌人并与其交战', !!searchEnc && !!spawned && spawned.location === encState.players[0].location && spawned.engagedWith.indexOf(encState.players[0].id) >= 0, spawned && spawned.location + '/' + spawned.engagedWith.join(','));

const danger = fresh();
danger.chaos = ['+1'];
const dangerInv = danger.players[0];
E.registerContent({ cards: { 04199: Object.assign({}, P.cards['04199'], { cost: 0 }) } });
dangerInv.hand.push('04199');
dangerInv.resources = 5;
E.act(danger, { type: 'play', index: dangerInv.hand.indexOf('04199') }, dangerInv.id, () => 0.2);
const dangerAtt = (danger.attachments || []).filter((a) => a.cardId === '04199')[0];
ok('封印：危险预感放置入场并封印标记', !!dangerAtt && danger.chaos.length === 0 && danger.sealedTokens.length === 1, JSON.stringify(dangerAtt) + '/' + danger.sealedTokens.length);
dangerInv.stats.int = 5;
const dangerTest = E.helpers.runTest(danger, 'int', 3, () => 0.2, { inv: dangerInv });
ok('封印：下一次检定改为结算被封印标记，随后弃掉危险预感', dangerTest === true && danger.lastTest.token === '+1' && (danger.attachments || []).filter((a) => a.cardId === '04199').length === 0 && danger.chaos.indexOf('+1') >= 0, danger.lastTest.token + '/' + danger.chaos.join(','));

const branchState = fresh();
const branchInv = branchState.players[0];
E.registerContent({
  cards: {
    testSpell: { id: 'testSpell', name: '测试法术', type: 'asset', slot: 'Arcane', cost: 0, traits: '法术' },
    60429: Object.assign({}, P.cards['60429'], { cost: 0 })
  }
});
branchInv.assets = ['testSpell'];
branchInv.assetInstances = [{ id: 'testSpell', exhausted: false, uses: 0, usesMax: 0 }];
branchInv.hand.push('60429');
branchInv.resources = 5;
branchState.chaos = ['skull'];
E.act(branchState, { type: 'play', index: branchInv.hand.indexOf('60429') }, branchInv.id, () => 0.2);
auto(branchState);
ok('随机揭示：符号标记分支给法术 +1 充能', branchInv.assetInstances[0].uses === 1, branchInv.assetInstances[0].uses);

const branchOther = fresh();
const boInv = branchOther.players[0];
E.registerContent({
  cards: {
    testSpell2: { id: 'testSpell2', name: '测试法术二', type: 'asset', slot: 'Arcane', cost: 0, traits: '法术' },
    60429: Object.assign({}, P.cards['60429'], { cost: 0 })
  }
});
boInv.assets = ['testSpell2'];
boInv.assetInstances = [{ id: 'testSpell2', exhausted: false, uses: 0, usesMax: 0 }];
boInv.hand.push('60429');
boInv.resources = 5;
branchOther.chaos = ['+1'];
E.act(branchOther, { type: 'play', index: boInv.hand.indexOf('60429') }, boInv.id, () => 0.2);
auto(branchOther);
ok('随机揭示：非符号分支给法术 +4 充能', boInv.assetInstances[0].uses === 4, boInv.assetInstances[0].uses);

const pardon = fresh();
const paInv = pardon.players[0];
E.registerContent({ cards: { 10024: Object.assign({}, P.cards['10024'], { cost: 0 }) } });
paInv.hand.push('10024');
paInv.resources = 5;
pardon.chaos = ['+1', '0', '-1'];
E.act(pardon, { type: 'play', index: paInv.hand.indexOf('10024') }, paInv.id, () => 0.2);
ok('随机揭示：每揭示一个非符号标记加入 1 个祝福', pardon.chaos.filter((x) => x === 'bless').length === 3, pardon.chaos.filter((x) => x === 'bless').length);

const prep = fresh();
const prepInv = prep.players[0];
E.registerContent({
  cards: {
    prepGun: { id: 'prepGun', name: '整装枪', type: 'asset', slot: 'Hand', cost: 3, traits: '道具. 武器. 枪械' },
    11023: Object.assign({}, P.cards['11023'], { cost: 0 })
  }
});
prepInv.hand.push('prepGun', '11023');
prepInv.resources = 5;
prepInv.actions = 3;
E.act(prep, { type: 'play', index: prepInv.hand.indexOf('11023') }, prepInv.id, () => 0.2);
ok('资产入场：整装以待从手牌减费打出枪械', prepInv.assets.indexOf('prepGun') >= 0 && prepInv.resources === 4 && prepInv.hand.indexOf('prepGun') < 0, prepInv.assets.join(',') + '/' + prepInv.resources);

const pickPrep = fresh();
const pickInv = pickPrep.players[0];
pickInv.hand.push('11022', '10041', '11023');
const prepTargets = E.getEventTargets(pickPrep, pickInv, '11023');
ok('资产入场：整装以待目标只列枪械手牌', prepTargets && prepTargets.options.length === 1 && prepTargets.options[0].id === '11022', prepTargets && prepTargets.options.map((x) => x.id).join(','));

const pickCharge = fresh();
const pcInv = pickCharge.players[0];
pcInv.assets = ['11066', '11022'];
pcInv.assetInstances = [{ id: '11066', exhausted: false, uses: 0, usesMax: 0 }, { id: '11022', exhausted: false, uses: 0, usesMax: 0 }];
const chargeTargets = E.getEventTargets(pickCharge, pcInv, '60429');
E.registerContent({ cards: { 60429: Object.assign({}, P.cards['60429'], { cost: 0 }) } });
pcInv.hand.push('60429');
E.act(pickCharge, { type: 'play', index: pcInv.hand.indexOf('60429') }, pcInv.id, () => 0.2);
const chargeOpts = pickCharge.pendingChoice && pickCharge.pendingChoice.options;
const charged = pcInv.assetInstances[0].uses > 0 && pcInv.assetInstances[1].uses === 0;
ok('持续/充能目标：重新充能只作用于法术或遗物支援', charged, pcInv.assetInstances.map((x) => x.id + ':' + x.uses).join(','));

console.log('\n' + pass + ' 通过 / ' + fail + ' 失败');
if (fail) process.exit(1);

