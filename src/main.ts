import { mountPlaceNotices } from './place-notices.ts';
import './place-notices.css';
import { assetUrl } from './asset-url.ts';
import './mobile-game-init.mjs';
import {cropBadgeAnchor} from './crop-cards.ts';
import './farm.css';
import './joystick.css';
import { FishingProof } from './fishing-proof.ts';
import '@fontsource-variable/nunito';
import './style.css';
import './level-flash.css';
import './skills.css';
import { viewWidth, viewHeight } from './viewport.ts';
import { t, localizeHtml, getLanguage, switchLanguage, onLanguageChange, bindLanguage, addPhrases } from './i18n.ts';
import './menus.css';
import { Box3, Mesh, Vector3 } from 'three';
import { World, type Entity, type Enemy } from './world.ts';
import { dogCoatOf } from './dog-world.ts';
import { dogFollows } from './guard-dog.ts';
import { KitLibrary, refinedAssets, sceneryKit, cropKit, fishKit, heroKit, spaceKit, wildsKit, brightKit, harshKit, dressingKit, placesKit, emberKit, landKit, KIT_FILES } from './assets.ts';
import { onArtLoaded } from './art-retry.ts';
import { LateArtQueue } from './late-art.ts';
import { parseHouse, activity } from './house-activities.ts';
import { HOUSE_FILE } from './house-view.ts';
import { initArtNote } from './art-status.ts';
import { SpaceFlight, planRoutes, type RouteOption, type SpaceEvent } from './space.ts';
import type { SpaceView } from './space-view.ts';
import { ShipSequence } from './ship-sequence.ts';
import { kitsFor } from './biomes.ts';
import { ENEMY_TYPES } from './enemy-types.ts';
import { FishingView, type PondView } from './fishing-view.ts';
import { PondSplash } from './pond-splash.ts';
import { mountBreakables } from './breakables-game.ts';
import { FishHuntingView } from './fish-hunting-view.ts';
import { FISH_HUNT_COOLDOWN_MS, fishHuntTargets, huntingPondAt, type FishHuntResult } from './fish-hunting.ts';
import { LakeGuardianView, guardianLake } from './lake-guardian-view.ts';
import { decorIcon } from './icons.ts';
import { CombatHud, fightNear, zoneInfo, aggro } from './hud-combat.ts';
import { QuestWalk } from './quest-walk.ts';
import { initWelcomeBack, type WelcomeBackApi } from './welcome-back.ts';
import { initWelcomeCards, CARDS_DIALOG } from './welcome-cards.ts';
import { mountMomentTips } from './moment-tips.ts';
import './welcome-cards.css'; // the welcome cards, the moment tips and the way pointer's ×
import './loop.css';
import './welcome-back.css';
import { ChallengeDirector, renderChallenge } from './hud-challenge.ts';
import { KeysGuide } from './hud-keys.ts';
import { readAirCombat, saveAirCombat, BOSS_BLOCK_ON, AIR, AIR_WINDOW, COMBO, JUMP, ComboMeter, SlideCombo, airWindow, pressKind, DIVE, DODGE, JumpInput, blockShare, hitShare, jumpsFor, canJump, diveCap, diveCritical, diveMultiplier, dodges, jumpKeyAction, perfectDodge, readSpaceKey, saveSpaceKey, type ComboHit, type Landing, type SpaceKey } from './jump-rules.ts';
import './combo-counter.css';
import { COUNTER, COUNTER_HTML, ComboCounterView, placeCounter, readHudBoxes, recordBest, summaryText, type Box, type CounterState, type Placement } from './combo-counter.ts';
import { POWER, PowerCharge, powerArea, powerCap, powerReach, powerShape } from './power-rules.ts';
import { PowerFx, brighter, powerWindup } from './power-fx.ts';
import { ATTACK_CHARGE_HTML, AttackCharge, hintSeen, markHint } from './power-hud.ts';
import { AttackHold, HOLD, UntouchedStreak } from './five-rules.ts';
import { WeaponPair, DRAW_TIME, PAIR_HOLD, autoHand, pairMode, sideGun, sideOpen, isGun, SIDE_LEVEL, type Hand } from './weapon-pair.ts';
import { sideButtonHtml, pairSettingHtml, swapFace, pairTarget } from './pair-ui.ts';
import * as M from './model.ts';
import {eliteDefeat} from './elite-rewards.ts';
import {EliteView} from './elite-view.ts';
import type {EliteTag} from './elite-roles.ts';
import {applyGameAction,isMalformedAction,type GameIntent,type ActionReply} from './actions.ts';
import { ContextGearSelection } from './context-gear.ts';
import { quickEatView, healingFoods, type FoodChoice } from './quick-eat.ts';
import { mountLongPress, cancelLongPresses } from './long-press.ts';
import { mountTouchButtons, cancelButtonTouches } from './touch-buttons.ts';
import { previewGear, canTryOn, autoHeld } from './try-on.ts';
import './quick-eat.css';
import './hud-first.css';
import { CALM_UNTIL_LEVEL, freshStart, tutorialPreview, calmHud, applyCalm, tendCritters, nearestCritter, type CritterWorld, welcomeCardsDue, oneGoal, chapterOneGuide, type FirstSeen } from './first-run.ts';
import { foldLists } from './fold-lists.ts';
import { CombatTimers, FishingInput, MovementControls, gameplayKey, handKey, keyboardBindings, movementKey, skillKeyIndex } from './gameplay-controls.ts';
import {mountJoystick} from './joystick.ts';
import { CombatSimulation, attackRange, BASE_SKILLS, SPECIALS, DZ, DISGUISE_KITS, shotColor, type CombatHit, type CombatEffect, type CombatAlly, type DisguiseAir } from './combat.ts';
import { AIR_CASTING, AIR_WEAPON, airCastBonus, airCastPlan, airSwingFor, diveStrikeFor, flightCarry, type AirCastRule } from './air-cast.ts';
import { AIR_MOVES, AIR_NAMES, CHAIN_SKILL, MOVE_SKILLS, moveAt } from './moves.ts';
import { skillTuning } from './skill-upgrades.ts';
import { skillPip } from './skill-pip.ts';
import { skillTip, BUFF_CHIPS } from './skill-info.ts';
import { skillSound } from './skill-sounds.ts';
import './upgrade-bench.css'; // the bench itself is lazy (modes.ts); its sheet also dresses the bag and the shop
import { CombatView } from './combat-view.ts';
import { SkillFx } from './skill-fx.ts';
import { terrainHeight, inWater } from './environments.ts';
import { mountSwim } from './swim.ts';
import { FishingSimulation, selectCatch, planCast, catchWeight, resolveMysteryCatch, newMysteryCaller, attractMystery, mysteryMissed, mysteryLanded } from './fishing.ts';
import { GroundGestures } from './gestures.ts';
import { ZOOM, clampZoom } from './camera-rig.ts';
import {clearSegment,WORLD_BOUNDS} from './navigation.ts';
import { journalBadges, journalTabsHtml, groupTarget, badgeCount, type JournalGroup } from './journal-badges.ts';
import { progressEntries, recordEvent, dailyRerollsUsed, storyStep, challengeTitle, asHelper, type ProgressKind } from './progression.ts';
import { STORY_STEPS } from './content.ts';
import { guideFinished, refuelForHome, questPlace, wildRoute, wildDanger, shopTabMatches, rodShopTab, energyKicker, chooseOwnPathHint, surpriseOk, COLOSSUS_BANNER_LEVEL, priceButtonState } from './guide.ts';
import { mountGardenGuide, mountSpaceHome, watchTabScroll, type GuideGoal } from './guide-ui.ts';
import { isTouch, GARDEN_GUIDE } from './guide.ts';
import type { GameBridge, GameAction, NetworkHooks, NetworkDrop } from './game-bridge.ts';
import { initOnline } from './online.ts';
import { defeatPaysPlayer, ownGround } from './safe-zone.ts';
import { PromptFocus, promptLabel } from './action-prompt.ts';
import { interactGap } from './interact-pick.ts';
import { attackIntent } from './attack-intent.ts';
import { VillageFun, pokeTarget, fencePoint, type PokeThing } from './village-fun.ts';
import { initHudLayout } from './hud-layout.ts';
import { hudIcon, skillArt, publishHudIcons } from './hud-icons.ts';
import { bagUi, bagCornerHtml, isDoubleTap, placeBagCard, type BagPrimary } from './bag-tile.ts';
import { mountHeroFace, portraitShot } from './hero-portrait.ts';
import { lookOf } from './looks.ts';
import { compileAsyncSafe } from './safe-compile.ts';
import { fits as fitsBag } from './storage-slots.ts';
import './ranking.css'; // ranking.ts itself is lazy (modes.ts); its sheet keeps its place in the cascade
import './tab-cues.ts';
import { initBots, neighboursOn, setNeighboursOn } from './bots.ts';
import type { ColossusEvent } from './colossus.ts';
import './colossus.css';
import { COLOSSUS_ID } from './colossus-content.ts';
import { colossusLid, colossusChoice, setColossusLid, COLOSSUS_LEVEL } from './colossus-sleep.ts';
import { initPlatform, toggleFullscreen } from './platform.ts';
import { titleCardHtml, titleOrbit, toggleProfiles } from './title-card.ts';
import './title-card.css';
import './extras.css';
import { installMode, promptInstall, onInstallChange, syncInstallButtons, installRowHtml, iosGuideHtml } from './install-app.ts';
import { slotMeterHtml, expandCardHtml } from './bag-slots-ui.ts';
import { initDeathBags } from './death-bags-view.ts';
import { Sfx, type Sound } from './sfx.ts';
import { audioOf, audioRowsHtml, bindAudioSliders, syncAudio, radio } from './audio-settings.ts';
import { PressBuffer } from './press-buffer.ts';
import { settingsExtrasHtml } from './settings-extras.ts';
import { CAMERA_PITCH, cameraPitch, setCameraPitch, type CameraPreset } from './camera-rig.ts';
try{setCameraPitch(localStorage.getItem('zoo-camera-view')??CAMERA_PITCH.initial);}catch{setCameraPitch(CAMERA_PITCH.initial);}
function saveCameraPitch(){try{localStorage.setItem('zoo-camera-view',String(cameraPitch()));}catch{/* this visit only */}world.cropCards?.bake();world.cropSignatures=[];} // the crop cards are drawn again from the new angle: once, when the slider is let go or a preset is picked
// The slider turns the camera while it is dragged and saves when it is let go.
if(typeof document!=='undefined'){document.addEventListener('input',e=>{const i=e.target as HTMLInputElement|null;if(!i?.matches?.('[data-camera-pitch]'))return;setCameraPitch(Number(i.value)>=52?CAMERA_PITCH.max:Number(i.value));world.resize();const o=document.querySelector('[data-camera-pitch-out]');if(o)o.textContent=`${Math.round(cameraPitch())}°`;});document.addEventListener('change',e=>{if((e.target as Element|null)?.matches?.('[data-camera-pitch]')){saveCameraPitch();settings();}});}
import { loadGraphics, saveGraphics, QUALITY, RESOLUTION, RESOLUTION_SETTINGS, type QualitySetting, type ResolutionSetting } from './graphics.ts';
import { frameSteps } from './frame-steps.ts';
import { createDrops } from './drops-view.ts';
import { Minimap, drawTerrain, drawWays, mapPoint, mapShade, MAP_PX } from './minimap.ts';
import { homeMap } from './maps/bake.ts';
import { toonMaterial, TOON_RAMP } from './toon.ts';
import { GUARDIANS, warmPlaces } from './warmth.ts';
import { DUSK_SKY } from './dusk.ts';
import { lightHand } from './ember-hand.ts';
import { creatureKit, planetCreatures } from './creature-art.ts';
import { outlineMaterial } from './outline.ts';
import { groundKeep, skyTexture } from './look.ts';
import { produceLots, upgradeCards, cookSellPlan } from './item-views.ts';
import { cookSellHtml, treeFertilizerNote } from './econ-ui.ts';
import './econ-ui.css';
import './item-views.css';
import { penHtml, penSignature, tickPen, collectText, dishesHtml, chosenFeed, feedChoice, type FarmUi } from './farm-ui.ts';
// Compact HUD sizes; imported last so it overrides style.css (and the online/platform styles) for the HUD only.
import './hud-compact.css';
import { HelperView } from './helper-view.ts';
import * as Helper from './helper.ts';
import { helperRow, helperPanel } from './helper-ui.ts';
import { autoPlanting, autoPlantSwitch } from './auto-plant.ts';
import { autoPlantRow } from './auto-plant-ui.ts';
import * as FarmHelper from './farm-helper.ts';
import { FarmHelperView } from './farm-helper-view.ts';
import { FarmHelperController } from './farm-helper-controller.ts';
import { farmHelperPanel } from './farm-helper-ui.ts';
import { homeChip } from './home-care.ts';
import * as Restock from './farm-restock.ts';
import './helper.css';
import { FriendCrew } from './friend-crew.ts';
import { setFriendDresser, friendModel, friendSignature } from './friend-view.ts';
import { SaveGuard } from './save-guard.ts';
import { installSaveGuardUi, restoreBackup, restoreRowHtml } from './save-guard-ui.ts';
import { PROFILE_SLOTS, activeSlot, activeKey, slotKey, setActiveSlot } from './profiles.ts';
import { ChatBubbles } from './friend-chat.ts';
import { Nameplates } from './nameplates.ts';
import { FRIENDS, FRIEND_IDS, type FriendId } from './friends.ts';
import { friendPanel, lockedHint, RESCUE_LINES } from './friend-ui.ts';
import './language.css';
import './house.css';
import { initHouse } from './house-ui.ts';
import { indoorStore, purposeHtml, wardrobeItem } from './house-stores.ts';
import { showsGain, type GainSource } from './work-effects.ts';
import { initLookShop } from './look-shop.ts';
import { initDyeUi } from './dye-ui.ts';
import { dyeIconClass } from './dye-skins.ts';
import { GROWTH } from './growth.ts';
import * as Tester from './tester.ts';
import './tester.css';
import './item-groups.css';
import './special-offers.css';
import './ui-tokens.css'; // design tokens for new CSS (type scale, palette, radii, outline, shadow)
import './hud-desk.css'; // last: the timed bonus line, level chip and desktop layout override the older HUD sheets
import './hud-ours.css'; // stage 2: our own HUD arrangement and look (dock, map panel, paw cluster), over every older HUD sheet
import './pair.css'; // the weapon pair's swap button (weapon-pair.ts)
import './tap-targets.css'; // very last: 44 px hit areas (promo/tap-probe.mjs)
import './news-inbox.css'; // the News inbox button, panel and the More menu (news-inbox-ui.ts)
import {perfFlags} from './perf-flags.ts';
import {matrixStats,updateSceneMatrices} from './scene-matrices.ts';
import {setDock,initDockFraming} from './dialog-dock';
import {iconPath} from './item-icons.ts';
import {gainPlace,TaskWatch} from './gain-feed.ts';
import {initGainFeed} from './gain-feed-ui.ts';
import './gain-feed.css'; // the pickup list, the plate's "+N" and the tracker tick
import { WORK_ACTIONS, CATCH_UP_ACTIONS, explorerAway } from './delivery.ts';
import { initStoredNote } from './delivery-ui.ts';
import * as IG from './item-groups.ts';
import { dogMayToss, dogTossFactor, DOG_TOSS_CD } from './guard-dog.ts';
import { DOG_GUARD, petFighter, petRoleId, type PetFighter } from './pet-guard.ts';
import { DUNGEON_PETS, PET_SKILLS } from './dungeon-content.ts';
import { PetGuardView } from './pet-guard-view.ts';
import { PetSurgeView } from './pet-surge-view.ts';
import { SURGE } from './pet-surge.ts';
import { HERO_MODEL_HEIGHT, HERO_SCALE } from './world.ts';
import { emit, connect, noteProgress } from './game-events.ts';
import type { GameServices, ServiceHost } from './game-services.ts';
import type { DungeonApi } from './dungeon.ts';
import { HARVEST, SKILL_NAME_RISE } from './feel-rules.ts';
import type { CtfApi } from './ctf.ts';
import type { RescueApi } from './rescue.ts';
import { initInbox, initMoreMenu } from './news-inbox-ui.ts';
import { reportLevelFor } from './news-inbox.ts';
import './goals.css';
import { initGoals } from './goals-ui.ts'; // long-term goals: the flag badge on the map and the Goals panel (docs/FIX-PLAN.md 5.5)
import { mountPlaceFlags } from './place-flags-view.ts'; // arrival flags in the world and on the map (place-flags.ts)
import { mountDecorMenu, moveStart, moveSpotOk, moveIntent, turnIntent, type MoveTarget } from './decor-move.ts'; // move / turn / pack away placed decorations and beds
import './decor-move.css';
// Settings > Controls: skill buttons side, size, opacity, custom layouts per screen type and custom PC keys (controls-ui.ts; its sheet comes late in the cascade on purpose).
import { initControls } from './controls-ui.ts';
import { controlsSectionHtml } from './controls-html.ts';
import type { KeyAction } from './controls-keys.ts';
import { socialHold } from './social-hold.ts';
import { needsDuplicateConfirm } from './shop-owned.ts';

// The HUD asks for the same ~40 elements several times a second: remember them while they stay in the page.
const $found=new Map<string,HTMLElement>();
/** Asked many times a frame: the live list of dialogs is read, the page is not searched. */
const dialogs=document.getElementsByTagName('dialog'),dialogOpen=()=>{for(let i=0;i<dialogs.length;i++)if(dialogs[i].open)return true;return false;};
const $ = <T extends HTMLElement = HTMLElement>(selector: string) => {let el=$found.get(selector);if(!el?.isConnected){el=document.querySelector<HTMLElement>(selector)??undefined;if(el)$found.set(selector,el);}return el as T;};
/** Write only what changed: an unchanged write still dirties style and layout, 8 times a second on a slow phone. */
const setText=(el:Element,v:string)=>{if(el.textContent!==v)el.textContent=v;};
const lastHtml=new WeakMap<Element,string>();
const setHtml=(el:Element,v:string)=>{if(lastHtml.get(el)===v)return false;lastHtml.set(el,v);el.innerHTML=v;return true;};
const lastWidth=new WeakMap<Element,string>();
const setWidth=(el:HTMLElement,v:string)=>{if(lastWidth.get(el)===v)return;lastWidth.set(el,v);el.style.width=v;};
/** The discovery pill's size, measured once per text change (its text is set in one place); 0 = measure again. */
const discoverySize={w:0,h:0};
// Sized by a ResizeObserver (after layout) instead of offsetWidth: reading it when the pill appears forced a ~60 ms layout on slow phones.
let discoveryObserver:ResizeObserver|null=null;
const esc = (value: string) => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
let saved: M.SaveState | null = null;
const saveGuard = new SaveGuard((() => { try { return localStorage; } catch { return null; } })());
try { saved = saveGuard.load(activeKey(), M.parseSave).state; } catch { /* Play remains available without storage. */ }
let state = saved ?? freshStart(M.newGame()); // a new player's save gets the first-minutes help (first-run.ts)
let started = false, modal = '', selectedItem: M.ItemId | null = null, activePlot = 0, lastFocused: HTMLElement | null = null;
let saveFailed = false, elapsed = 0, uiElapsed = 0, frameTime = 16;
const combatTimers = new CombatTimers();
const contextGear = new ContextGearSelection();
let gearState=state,gearPlanet=state.planet,gearWater=false,combatGearUntil=0;
const cooldowns = combatTimers.skills, skillDurations = [7,4,9,6];
/** The air forms of the four moves (moves.ts) cool down on their own, so a Rush may be followed by an air dash and a Quake by its dive. */
const airCooldowns = [0,0,0,0], airDurations = [6,4,7,5];
type FishPick={id:string;power:number;size:number;huge:boolean;mystery?:boolean;supergiant?:boolean};
type FishingRound={input:FishingInput;simulation:FishingSimulation<FishPick>;lastPhase:string;seen:{missed:number;bait:number;early:number;strains?:number};strainWarned?:boolean;tooEarlyUntil:number;ticket?:string;pending?:boolean;ready?:FishPick;proof?:FishingProof;approach:number;pondId:string;mysteryOut?:boolean};
let fishGame:FishingRound|null=null;
let fishingEpoch=0;
/** Where the last line went in, so the Cast button and F recast to the same spot. */
let lastCast:{id:string;x:number;z:number}|null=null;
let fishingWater='home';
let wildArmed:{kind:string;until:number}|null=null,shopTab='Weapons',journalTab:ProgressKind='story',craftStation:'craft'|'forge'='craft',craftTab='All';
let placement:{id:string;rotation:number;x:number;z:number;ok:boolean;move?:MoveTarget}|null=null,visiting:string|null=null,visitHome:M.SaveState|null=null;
let persistence:((state:M.SaveState)=>void)|null=null,network:NetworkHooks={role:null};
let actionHandler:((intent:GameIntent)=>Promise<ActionReply>)|null=null;
/** The Delvers' Vault (dungeon.ts), set up at the end of this file: its creatures are fought locally, also online. */
let dungeonApi:DungeonApi|null=null,dungeonSender:((message:Record<string,unknown>)=>boolean)|null=null;
/** Flag Rush at the Multiworld Gate (ctf.ts): its AI heroes are fought locally, also online. */
let ctfApi:CtfApi|null=null;
/** Rescue Call (rescue.ts): its raiders' stand-in bodies are fought locally, also online. */
let rescueApi:RescueApi|null=null;
/** The daily Colossus (colossus.ts), built with the other optional modes once their chunk is in (loadModes). */
let colossus:ColossusEvent|null=null;
/** The Village Almanac (insight.ts): the big-picture book and the disguise strength cards, one lazy chunk fetched when first needed. */
let insight:import('./insight.ts').InsightApi|null=null,insightLoading:Promise<void>|null=null;
function loadInsight():Promise<void>{return insightLoading??=import('./insight.ts').then(m=>{insight=m.initInsight({state:()=>state,openDialog,closeDialog,modal:()=>modal,art,esc,toast,panel:type=>{if(type==='shop')shop();else if(type==='bag')inventory();else if(type==='quests')quests();},go,journal:tab=>{journalTab=tab as ProgressKind;quests();},saveKey:activeKey,popups:()=>inbox.popups,
  calm:()=>freeNow()&&!fightNear(world.enemies,world.position.x,world.position.z,16)});},error=>{insightLoading=null;throw error;});}
function openInsight(...args:Parameters<import('./insight.ts').InsightApi['open']>){void loadInsight().then(()=>insight?.open(...args)).catch(()=>toast('The Almanac could not be opened. Check your connection and try again.','📒'));}
let modes:typeof import('./modes.ts')|null=null,modesLoading:Promise<void>|null=null,rankingApi:{open():void}|null=null,newsApi:{open(tab?:'news'|'soon'):void}|null=null,rankingTapOff:(()=>void)|null=null;
/**
 * Runs one intent through the shared rules (actions.ts), or the server online. A refusal comes back with its reason in
 * plain words (refusals.ts) and is shown as a toast. Two kinds stay off the screen and go to the console for developers:
 * a malformed intent (the generic "not available" text: a bug in the caller, nothing the player can act on), and any
 * refusal of a `quiet` intent, which the helpers send by themselves (another worker or the player got there first).
 */
async function perform<T=any>(type:string,payload:Record<string,unknown>={},{quiet=false}:{quiet?:boolean}={}):Promise<T|undefined>{
  const before=state.level,original=state,online=!!actionHandler,gift=state.welcome==='pending',energy=state.energy,kind=String(payload.kind??'story');
  // The entry a claim pays (for the reward event), read before the claim marks it. Read from a copy: listing the entries refreshes them, and
  // online the save must stay as the server last sent it. A lookup that fails only means no event; the action still runs and reports its own refusal.
  let claim:ReturnType<typeof progressEntries>[number]|undefined;if(type==='claimQuest'||type==='claimProgress')try{claim=progressEntries(structuredClone(state),kind as ProgressKind).find(e=>type==='claimQuest'||e.id===payload.id);}catch{/* no event */}
  try{const result=actionHandler?(await actionHandler({type,payload})).result:applyGameAction(state,{type,payload},{now:Date.now(),random:Math.random});
    if(state!==original)return undefined;if(!online)levelCheck(before);save();updateHud();if(gift&&state.welcome==='done'&&type.startsWith('harvest')&&!world.story?.tells('gift'))pepperGift();
    // Events for the feature modules (game-events.ts): the player's own harvest, and a claimed reward.
    if(result&&claim)emit('reward',{kind,entry:claim,energy:state.energy-energy});else if(result&&type.startsWith('harvest')){const crops=([] as string[]).concat(result as string|string[]);if(crops[0])emit('harvest',{crops,all:type!=='harvest',first:gift&&state.welcome==='done'});}
    return result as T;
  }catch(error){if(state===original)reportRefusal(type,payload,error,quiet);return undefined;}
}
function reportRefusal(type:string,payload:Record<string,unknown>,error:unknown,quiet:boolean){
  const message=error instanceof Error?error.message:'';
  if(isMalformedAction(error)){console.warn(`[zoo] malformed action "${type}"`,payload,error);return;}
  if(quiet||!message){console.debug(`[zoo] ${type} skipped: ${message||String(error)}`,payload);return;}
  toast(t(message),'💭');
}
// The starship (set up once the world exists); while flying, space replaces the world.
let shipSequence:ShipSequence|undefined,flight:SpaceFlight|null=null,arriving=false,launchPending=false;
// The graphics governor ignores the first seconds after starting or landing: model files are still
// arriving and shaders compiling, and those hitches say nothing about how fast the device is.
let settledAt=0;const settle=()=>{settledAt=performance.now()+4000;};
const frameListeners=new Set<(dt:number)=>void>(),actionListeners=new Set<(action:GameAction)=>void>();
function languageSelector(place:string){return `<div class="language-picker"><label for="language-${place}">Language</label><select id="language-${place}" data-language aria-label="Language"><option value="en" data-i18n-skip ${getLanguage()==='en'?'selected':''}>English</option><option value="vi" data-i18n-skip ${getLanguage()==='vi'?'selected':''}>Tiếng Việt</option></select></div>`;}
/** Space jumps by default; 'attack' is the old way (then Left Shift jumps). Per device, like the keyboard guide (jump-rules.ts). */
let spaceKey:SpaceKey=readSpaceKey((()=>{try{return localStorage;}catch{return null;}})());
/** The one switch for jumping and air combat (jump-rules.ts AIR_COMBAT_STORE): on by default, per device. airOn() is what the game obeys: online it stays off for now, so a room never mixes rules. */
let airCombat=readAirCombat((()=>{try{return localStorage;}catch{return null;}})());
function airOn(){return airCombat&&!actionHandler;}
function keyboardSettings(){
  const selected=state.settings.keyboardLayout==='classic'?'classic':'wasd';
  const description=selected==='wasd'?'WASD: move · J/K/L/;: skills · P: journal':'Arrows: move · Q/W/E/R: skills · J: journal';
  const store=(()=>{try{return localStorage;}catch{return null;}})();void store;
  const master=`<div class="settings-row air-combat-settings"><div><strong>Jump and air combat</strong><small>${airCombat?(actionHandler?'On in solo play. Online play uses the classic rules for now.':'Jump, air moves, dodging and combos.'):'Off: the classic fight, with Space as the basic attack.'}</small></div><button class="toggle ${airCombat?'on':''}" role="switch" aria-checked="${airCombat}" data-action="air-combat" aria-label="Jump and air combat"></button></div>`;
  const space=!airOn()?'':`<div class="settings-row keyboard-settings space-key-settings"><div><strong>Space key</strong><small>${spaceKey==='jump'?'Space: jump · F or N: attack (hold: power strike) · H: eat':'Space: attack · Left Shift: jump · F or N: attack (hold: power strike) · H: eat'}</small></div><div class="segmented" role="radiogroup" aria-label="Space key">${(['jump','attack'] as const).map(kind=>`<button role="radio" aria-checked="${spaceKey===kind}" class="${spaceKey===kind?'on':''}" data-action="space-key" data-kind="${kind}">${kind==='jump'?'Jump':'Basic attack'}</button>`).join('')}</div></div>`;
  return master+space+`<div class="settings-row keyboard-settings"><div><strong>PC keyboard layout</strong><small>${description}</small></div><div class="segmented" role="radiogroup" aria-label="PC keyboard layout">${(['classic','wasd'] as const).map(layout=>`<button role="radio" aria-checked="${selected===layout}" class="${selected===layout?'on':''}" data-action="keyboard-layout" data-kind="${layout}">${layout==='wasd'?'WASD + JKL;':'Arrows + QWER'}</button>`).join('')}</div></div>`;
}
const app = $('#app');
app.innerHTML = `
  <div id="darkness" hidden></div><div id="world-labels" aria-label="Nearby places"></div>
  <div id="hud" hidden>
    <header class="player-card"><div class="player-name"><strong id="player-name"></strong><div class="hero-energy" role="group" aria-label="Energy"><span>${hudIcon('bolt')}</span><b id="energy">0</b></div></div><div class="hero-face"><button class="avatar" data-action="bag" aria-label="Open character and backpack"><span>${hudIcon('sprout')}</span><img class="hero-pic" alt="" hidden draggable="false"></button><span class="level-badge" role="group" aria-label="Level"><b id="level-text">1</b></span></div><div class="player-details"><div class="meter health"><div id="hp-fill"></div><span id="hp-text">100 / 100</span></div><div class="meter experience"><div id="xp-fill"></div><span id="xp-text">EXP 0 / 32</span></div><div class="location"><span class="location-dot"></span><span id="zone-name">Clover Village</span></div></div></header>
    <nav class="top-actions" aria-label="Game menu"><button class="icon-button" data-action="bag" title="Backpack · I" aria-label="Backpack">${hudIcon('bag')}</button><button class="icon-button" data-action="quests" title="Journal · J" aria-label="Quest journal">${hudIcon('journal')}<i id="quest-dot"></i></button><button class="icon-button inbox-button" data-action="news" title="News" aria-label="News">${hudIcon('news')}<i class="inbox-count" hidden></i></button><button class="icon-button more-button" data-action="more" title="More" aria-label="More" aria-haspopup="true" aria-expanded="false">${hudIcon('more')}<i class="more-count" hidden></i></button><div id="more-menu" role="menu" hidden></div><div id="more-stash" hidden><button class="icon-button" data-action="ranking" title="Ranking" aria-label="Ranking">${hudIcon('ranking')}<i id="news-count" class="news-count" hidden></i></button><div id="social-slot"></div><button class="icon-button" data-action="help" title="How to play" aria-label="How to play">${hudIcon('help')}</button><div id="platform-slot"></div><button class="icon-button" data-action="settings" title="Settings" aria-label="Settings">${hudIcon('settings')}</button></div></nav>
    <div class="tracker-stack"><button id="tracker-chip" class="tracker-chip" data-action="trackers" aria-label="Show quest and bounty" hidden><span id="chip-quest">🥕 0/3</span><span id="chip-chal"></span><span id="chip-bounty">🎯</span><i>▸</i></button><div class="tracker-panels"><aside class="quest-tracker"><button class="tracker-fold" data-action="trackers" aria-label="Fold quest and bounty">▾ Fold</button><div class="eyebrow">ADVENTURE <span id="quest-chapter">1 / 9</span></div><button id="quest-summary" data-action="quests"><span class="quest-icon" id="quest-icon">🥕</span><span><strong id="quest-title">A little green beginning</strong><small id="quest-task">Harvest 3 crops · 0 / 3</small></span><b class="tracker-count" id="quest-count"></b><span class="chevron">›</span></button><div class="quest-progress"><i id="quest-fill"></i></div><button id="quick-claim" data-action="claim" hidden>Collect your reward ✨</button></aside>
    <button id="challenge-tracker" class="challenge-tracker" data-action="journal-tab" data-kind="challenges" hidden><span class="ch-ring" aria-hidden="true"><span class="ch-icon">⏱️</span></span><div><strong>Quick challenge</strong><small></small></div><b class="tracker-count"></b></button>
    <button id="bounty-tracker" class="bounty-tracker" data-action="journal-tab" data-kind="bounties"><span>🎯</span><div><strong id="bounty-title">A new bounty</strong><small id="bounty-task">Find your next adventure</small></div><b class="tracker-count" id="bounty-count"></b></button></div><div id="buff-bar" aria-label="Active effects"></div><div class="quick-eat"><button id="quick-eat" class="idle" data-action="quick-eat" title="Eat · H" aria-label="Eat"><span id="quick-eat-icon" aria-hidden="true">🍽️</span><b id="quick-eat-count">0</b></button><button class="quick-eat-pick" data-action="quick-eat-pick" aria-label="Choose food" aria-expanded="false">▾</button><div id="quick-eat-menu" hidden></div></div></div><button class="minimap" data-action="map" aria-label="Open village map"><canvas id="minimap" width="150" height="150"></canvas><span>N</span><small id="map-caption">CLOVER VILLAGE</small></button>
    <div id="boss-bar" hidden><span id="boss-icon">👑</span><div><div class="boss-head"><strong id="boss-name"></strong></div><div class="boss-meter"><i id="boss-fill"></i></div></div></div>
    <div id="target-frame" hidden aria-live="off"><span class="target-icon"></span><div><div class="target-head"><strong></strong><span class="target-level">Lv 1</span></div><div class="target-meter"><i></i><b class="target-hp"></b></div></div></div>
    <div id="zone-banner" role="status"><strong id="banner-name">Clover Village</strong><small id="banner-detail">A little place to call home</small><span id="banner-chip"></span></div>
    <button id="reel-button" class="reel-hud" data-action="reel" hidden aria-label="Reel in the line"><span class="reel-icon" aria-hidden="true">🎣</span><span id="reel-text">Reel</span></button><div id="fish-hint" role="status" hidden></div>
    <div id="context-prompt" hidden><button id="interact-button" data-action="interact"><kbd>F</kbd><i id="interact-icon" aria-hidden="true"></i><span id="interact-text">Interact</span></button></div>
    <div class="bottom-bar"><div class="skills" aria-label="Combat skills"><button class="skill skill-spin" data-action="skill" data-index="0" aria-label="Q Petal Gale"><kbd>Q</kbd><span>${hudIcon('gale')}</span><small>Petal Gale</small><b class="cooldown"></b></button><button class="skill skill-dash" data-action="skill" data-index="1" aria-label="W Breeze Step"><kbd>W</kbd><span>${hudIcon('breeze')}</span><small>Breeze Step</small><b class="cooldown"></b></button><button class="skill skill-stomp" data-action="skill" data-index="2" aria-label="E Root Quake"><kbd>E</kbd><span>${hudIcon('quake')}</span><small>Root Quake</small><b class="cooldown"></b></button><button class="skill skill-special" data-action="skill" data-index="3" aria-label="R Paw Storm"><kbd>R</kbd><span>${hudIcon('paw')}</span><small id="special-name">Paw Storm</small><b class="cooldown"></b></button><button class="attack-pad" data-action="attack" aria-label="Basic attack" title="Basic attack">${hudIcon('attack')}</button></div><div id="keys-guide" class="keys-guide" aria-label="Keyboard controls"></div><button id="pair-swap" class="pair-swap" data-action="pair-swap" aria-label="Swap weapon" title="Swap weapon (Tab)" hidden></button><div class="control-hint"><span>Click to wander</span><i>•</i> <span id="movement-hint">Arrows to move</span> <i>•</i> <kbd>Space</kbd> attack</div><button class="home-button" data-action="return-home" title="Return home">${hudIcon('home')} <span>Home</span></button></div>
    <div id="touch-controls"><button data-move="ArrowUp" aria-label="Move up">▲</button><div><button data-move="ArrowLeft" aria-label="Move left">◀</button><button data-action="attack" aria-label="Attack">⚔</button><button data-move="ArrowRight" aria-label="Move right">▶</button></div><button data-move="ArrowDown" aria-label="Move down">▼</button></div>
    <div id="environment-bar" aria-label="Environment"></div><div id="placement-bar" hidden><p><span id="placement-name"></span><span id="placement-hint"></span></p><div class="placement-buttons"><button class="sky-button" data-action="rotate-decor">↻ Rotate</button><button class="primary" data-action="confirm-place">✔ Place</button><button class="soft-button" data-action="cancel-decor" aria-label="Cancel">✕</button></div></div><div id="visit-banner" hidden></div>
    <button id="discovery-progress" data-action="discovery" aria-label="Discovery log"><b aria-hidden="true">?</b><span id="discovery-text"></span></button>
    <div class="save-indicator" id="save-status">● Saved on this device</div>
  </div>
  <div id="space-hud" hidden>
    <div class="space-top"><div class="space-fuel" aria-label="Fuel"><span>⛽</span><div class="fuel-meter"><i id="fuel-fill"></i></div><b id="fuel-text">100</b></div><div class="space-speed"><b id="space-speed">0</b><small>km/s</small></div><div class="energy"><span>ϟ</span><b id="space-energy">0</b></div></div>
    <canvas id="space-radar" width="150" height="150" aria-label="Radar: yellow dots are stardust, question marks are undiscovered planets"></canvas>
    <div id="space-labels"></div><div id="space-hint" role="status"></div><div id="space-floats"></div>
    <button id="land-button" data-action="land" hidden><span id="land-title">🛬 Land</span><small id="land-name"></small></button>
    <button id="autopilot-skip" data-action="autopilot-skip" hidden>⏭ Skip</button>
    <button id="boost-button" aria-label="Boost (Shift or Space)"><span>🚀</span><small>Boost</small></button>
    <div class="space-help">Hold to steer <i>•</i> <kbd>W</kbd> <kbd>A</kbd> <kbd>D</kbd> fly <i>•</i> <kbd>Shift</kbd> boost <i>•</i> <kbd>S</kbd> brake <i>•</i> <kbd>L</kbd> land</div>
  </div>
  <div id="warp-flash"></div>
  ${titleCardHtml({name:saved?.name??'',color:state.color,colors:M.COLORS,colorNames:['Sky blue','Rose pink','Leaf green','Honey yellow','Lavender','Terracotta'],returning:!!saved,language:languageSelector('welcome'),profiles:profilePicker(),online:import.meta.env.VITE_ONLINE_URL?`<a id="online-link" class="online-link" hidden href="${esc(String(import.meta.env.VITE_ONLINE_URL))}">🌐 ${t('Play online with friends')} →</a>`:'',esc,t})}
  <div id="dialog-layer" hidden><section id="dialog" role="dialog" aria-modal="true" aria-labelledby="dialog-title"><header><span id="dialog-icon" aria-hidden="true"></span><div><span id="dialog-kicker" class="eyebrow">MAKE YOURSELF AT HOME</span><h2 id="dialog-title"></h2></div><button class="close-button" data-action="close" aria-label="Close dialog">×</button></header><div id="dialog-body"></div></section></div>
  <div id="toasts" role="status" aria-live="polite"></div><div id="floating-text"></div><div id="bubble-layer"></div><div id="damage-flash"></div>
`;
// The News inbox (news-inbox-ui.ts): level-ups, unlocks and rewards gather there instead of popping up mid-screen; the ⋯ More menu holds the dock buttons used less often.
const goals=initGoals($('#hud'),{esc,openDialog});
const inbox=initInbox({state:()=>state,save,esc,openDialog,closeDialog,modal:()=>modal||null,go:target=>{({quests,achievements:()=>{journalTab='achievements';quests();},bag:()=>{bagMode='bag';inventory();},insight:()=>openInsight('report'),map,shop,ranking:()=>{/* the "New game updates" entry: the board's News section */if(newsApi)newsApi.open();else if(rankingApi)rankingApi.open();else $<HTMLButtonElement>('#hud [data-action="ranking"]').click();},discovery:planets} as Record<string,()=>void>)[target]?.();}});
initMoreMenu();
const refreshStaticLanguage=bindLanguage(app), refreshWorldLanguage=bindLanguage($('#world'));
// Scenery is batched when a world is built, so give the small scenery kit a moment
// to arrive first. A slow connection starts with the simple shapes instead.
$('#title-screen').inert=true;
await Promise.race([Promise.all([sceneryKit.load(),wildsKit.load()]),new Promise(resolve=>setTimeout(resolve,4000))]);
$('#title-screen').inert=false;
const graphics=loadGraphics(state.settings.lowGraphics);graphics.setResolution(state.settings.renderRes??'auto');
let world: World;
try { world = new World($('#world'), state, { antialias: !(graphics.mobile && devicePixelRatio >= 2) }); }
catch (error) { app.innerHTML = localizeHtml('<div class="fatal"><h1>Your garden needs WebGL</h1><p>Enable hardware acceleration in your browser, then reload this page.</p><p>Your saved adventure is safe.</p></div>'); throw error; }
const swim=mountSwim({world,active:()=>started,toast:(message,icon)=>toast(message,icon),sound:kind=>tone(kind)}); // crossing water: wade, swim, glide (swim.ts)
const placeFlags=mountPlaceFlags({world,state:()=>state,active:()=>started&&world.state===state&&!visiting&&!flight&&!arriving&&!shipSequence?.busy&&state.hp>0&&!document.body.classList.contains('in-mode'),online:()=>!!actionHandler,calm:()=>world.selected?.kind!=='enemy'&&!world.enemies.some(e=>{if(e.hp<=0)return false;const d=Math.hypot(e.x-world.position.x,e.z-world.position.z);return e.boss?d<35&&(aggro(e)||e.hp<e.maxHp):d<16&&aggro(e);}),planted:place=>{toast(t('Flag planted: {place}',{place:t(place.name)}),'🚩');tone('flag');},storage:(()=>{try{return localStorage;}catch{return null;}})()}); // arrival flags (place-flags-view.ts)
frameListeners.add(titleOrbit(world,()=>started)); // the title card floats over the village, the camera swaying slowly (title-card.ts)
onInstallChange(()=>syncInstallButtons());
initDockFraming(world.camera); // desktop menus dock right; slide the picture so the hero stays clear (dialog-dock.ts)
// Your guard dog: none while visiting someone else's garden (it stays at your own pen).
world.ownDog=()=>visiting?null:dogCoatOf(state);
world.petStaysHome=()=>!!visiting; // and your pet waits there too (pet-pen.ts)
world.applyGraphics(graphics.profile, graphics.ratio);world.fx?.setTextLayer($('#floating-text'));
// Over-head HP bars, target frame and boss bar; the trackers fold to a chip in fights ('auto'), or as the player asks.
// The timed bonus line (hud-challenge.ts) and the desktop keyboard guide (hud-keys.ts).
const challenges=new ChallengeDirector({state:()=>state,active:()=>started&&surpriseOk(state.level,world.enemies.some(e=>e.hp>0&&aggro(e)))&&!modal&&!visiting&&!flight&&!world.interior&&state.hp>0&&world.state===state,
  chances:()=>{const p=world.position,near=(r:number,boss:boolean)=>world.enemies.some(e=>e.hp>0&&e.boss===boss&&Math.hypot(e.x-p.x,e.z-p.z)<r);
    return {kill:near(45,false),skill:near(30,false)||near(30,true),harvest:world.planet==='home'&&state.plots.filter(x=>x.crop).length>=4,fish:!!contextGear.forFishing(state)&&world.entities.some(e=>e.pond&&Math.hypot(e.x-p.x,e.z-p.z)<25),boss:world.enemies.some(e=>e.boss&&e.hp>0&&aggro(e)&&Math.hypot(e.x-p.x,e.z-p.z)<25)};},
  start:async type=>!!await perform('startChallenge',{kind:type}),claim:async id=>!!await perform('claimProgress',{kind:'challenges',id}),toast:(text,icon)=>toast(text,icon),won:()=>tone('success')});
const keysGuide=new KeysGuide($('#keys-guide'),(()=>{try{return localStorage;}catch{return null;}})());
const combatHud=new CombatHud($('#world-labels'),(x,y,z)=>world.screen(x,y,z));let trackerMode:'auto'|'open'|'fold'='auto',wasFight=false;
// The whole-world minimap (minimap.ts): terrain cached per world, markers redrawn five times a second.
const minimap=new Minimap($<HTMLCanvasElement>('#minimap'),$('#map-caption'),()=>started?{goal:world.story?.mark(),planet:world.planet,layout:world.environment.layout,position:world.position,facing:world.facing,entities:world.entities,enemies:world.enemies,
  penBuilt:M.penBuilt(world.state),ready:[...world.entities.filter(e=>e.kind==='plot'&&!!world.state.plots[e.index!]?.crop&&M.cropProgress(world.state.plots[e.index!])>=1),...(world.planet==='home'?M.readyAnimals(world.state).flatMap(a=>world.farmView?.positionOf(a.uid)??[]):[])],remotes:[...world.remotePlayers.values()].filter(r=>r.mesh.visible).map(r=>r.mesh.position),flags:world.state===state?placeFlags.marks():[],flagColor:state.color}:null);
const movement = new MovementControls(world.keys);
const joystick=mountJoystick($('#hud'),()=>started&&!uiBlocked()&&!placement&&!flight,direction=>{world.joystickInput=direction;});
const controls=initControls({hud:$('#hud'),store:(()=>{try{return localStorage;}catch{return null;}})(),joystickSide:()=>state.settings.joystickSide,joystickOn:()=>joystickEnabled(),
  keyContext:()=>({layout:state.settings.keyboardLayout,air:airOn(),space:spaceKey}),skillNames:()=>skillList().map(s=>s.name),
  canEdit:()=>started&&!flight&&!fishGame&&!world.interior&&!visiting&&!document.body.classList.contains('in-mode')&&!document.body.classList.contains('indoors')&&!$('#hud').classList.contains('fishing'),
  changed:()=>{airApplied=null;measureHud();const k=document.querySelector('#interact-button kbd');if(k)k.textContent=controls.label('interact')||'F';},
  settings:()=>settings(),closeDialog:()=>closeDialog(),openDialog:(type,title,body,kicker,icon)=>openDialog(type,title,body,kicker,icon),toast:(message,icon)=>toast(message,icon),modal:()=>modal||null});
const combatView=new CombatView(world.scene);
// Laser gaze beams, electric bolts and bursts, scorch marks and the ⚡ mark (skill-fx.ts), for the explorer and remote players alike.
const skillFx=new SkillFx(world.scene,world.fx??null,{
  explorerAt:(x,z)=>Math.hypot(world.position.x-x,world.position.z-z)<1.5?world.player:[...world.remotePlayers.values()].find(r=>r.mesh.visible&&Math.hypot(r.pose.x-x,r.pose.z-z)<1.5)?.mesh??null,
  ground:(x,z)=>world.interior?0:Math.max(0,terrainHeight(world.environment.layout,{x,z})),targets:()=>world.enemies,sound:kind=>tone(kind),
  density:()=>world.fx?.density??1,isLocal:(x,z)=>Math.hypot(world.position.x-x,world.position.z-z)<1.5});
combatView.electric=(x,y,z,dx,dz)=>skillFx.crackle(x,y,z,dx,dz);
combatView.trail=(x,y,z,color)=>world.fx?.burst({x,z},{n:1,glow:true,color,size:.06,life:.38,speed:.25,up:.15,gravity:0,y:y-.15,spread:.1});
world.onElectricShot=(x,y,z,dx,dz)=>skillFx.crackle(x,y,z,dx,dz);world.onElectricPop=(x,z)=>skillFx.shock({x,z,kind:'impact',radius:.7,color:'#8fdcff',look:'shock'},false,false);
const combat=new CombatSimulation({
  position:()=>world.position,facing:()=>world.facing,face:angle=>world.facing=angle,
  moving:()=>world.moving,skillLevel:i=>M.skillLevel(state,i),
  // In a jump (solo, with jumping on) what the explorer casts or fires begins at its height (combat.ts up, shoot).
  height:()=>airOn()?world.jump?.height??0:0,
  // The pet shoots only while it follows you away from home (pet-pen.ts); waiting by the pen it never fights.
  pet:()=>petShooter(0),pet2:()=>petShooter(1),
  // The guard dog tosses bones only while it follows you away from home (guard-dog.ts); your target first.
  dog:()=>{const g=world.guardDogs;return g&&started&&!visiting&&!fishGame&&!world.boarded&&dogMayToss(g.place,world.planet,world.position,!!world.interior)?{x:g.link.x,z:g.link.z,dmg:dogTossFactor(state.level),cd:DOG_TOSS_CD,guard:DOG_GUARD,target:world.selected?.kind==='enemy'?(world.selected as Enemy).id:null}:null;},
  // Pets fight only what fights you, and guard you (pet-guard.ts): your chosen creature, your health, and the guard's picture.
  focus:()=>world.selected?.kind==='enemy'?(world.selected as Enemy).id:null,health:()=>state.hp/Math.max(1,M.maxHp(state)),guarded:event=>petGuardView.show(event),surged:event=>{if(surgeLocal())surgeView.show(event);},
  targets:()=>world.enemies,weapon:()=>M.weaponStats(state),stats:()=>M.activeStats(state),
  move:(x,z)=>{const steps=Math.max(1,Math.ceil(Math.hypot(x,z)/.2));for(let i=0;i<steps;i++)world.move(x/steps,z/steps);},
  // A portal (backstab, teleport) passes through a boss's body (boss-feel.ts); walls still stop it.
  teleport:(x,z)=>{world.passBodies=true;try{const steps=Math.max(1,Math.ceil(Math.hypot(x,z)/.2));for(let i=0;i<steps;i++)world.move(x/steps,z/steps);}finally{world.passBodies=false;}},
  // The first own hit after a weapon swap does +20% (weapon-pair.ts); a pet's shot leaves the bonus waiting.
  hit:(target,impact)=>{const m=impact.helper?1:pair.takeBonus();if(m!==1)impact={...impact,amount:impact.amount*m};hit(target as Enemy,impact.amount,impact.stun,impact);},
  clearShot:(from,to)=>clearSegment(from,to,world.shotObstacles(),{bounds:WORLD_BOUNDS,clearance:.05}),
  effect:effect=>{castEffects?.push(effect);showEffect(effect);pondSplash.effect(effect);pokeEffect(effect);breakables.effect(effect);emitAction({kind:'effect',effect});},
  heal:fraction=>{if(!actionHandler)state.hp=Math.min(M.maxHp(state),state.hp+M.maxHp(state)*fraction);},
  execute:(target,fraction)=>executeEnemy(target as Enemy,fraction),
  status:(target,kind,duration)=>{if(dungeonApi?.owns(target)||ctfApi?.owns(target)||rescueApi?.owns(target)){world.statusEnemy(target as Enemy,kind,duration);return;}if(actionHandler)return;if(!network.status?.(target.id,kind,duration))world.statusEnemy(target as Enemy,kind,duration);},
  moveTarget:(target,x,z)=>{if(dungeonApi?.owns(target)||ctfApi?.owns(target)||rescueApi?.owns(target)){moveEnemy(target as Enemy,x,z);return;}if(actionHandler)return;if(!network.moveTarget?.(target.id,x,z))moveEnemy(target as Enemy,x,z);},
});
combatHud.isMarked=id=>combat.marked.has(id);
// Weapon pair (weapon-pair.ts): a side gun swapped in by distance (Auto) or by Tab and the swap button (Manual). The hand lives in
// state.hand (never saved), the view flips one hidden mesh, and the server hears 'swap' so its copy of the fight holds the same weapon.
const pair=new WeaponPair(),pairClock=()=>performance.now()/1000;let pairNoted=false,pairHeldUntil=0;
function pairSwap(to:Hand,forced=false){const side=!!sideGun(state);if(!pair.swap(to,pairClock(),side))return false;if(forced)pairHeldUntil=pairClock()+PAIR_HOLD; // a forced swap holds against the auto swap for a moment
  if(pair.hand==='side')state.hand='side';else delete state.hand;world.showHand(pair.hand);combat.swapped();combatTimers.attackCooldown=Math.max(combatTimers.attackCooldown,DRAW_TIME);
  emitAction({kind:'swap',hand:pair.hand});tone('swing');pairButton();updateHud();return true;}
let pairFace='',pairEl:HTMLButtonElement|null=null;function pairButton(){const b=pairEl?.isConnected?pairEl:(pairEl=document.querySelector<HTMLButtonElement>('#pair-swap'));if(!b)return;const on=started&&!!sideGun(state)&&!visiting;if(!on&&pairFace==='off')return; // the usual case (no side gun): nothing built per frame
  const face=on?`${pair.hand}|${state.gear.side}|${state.gear.weapon}|${pairMode(state)}`:'off';if(face===pairFace)return;pairFace=face;b.hidden=!on;document.body.classList.toggle('pair-on',on);if(on){b.innerHTML=`<span>${art(pair.hand==='main'?state.gear.side!:state.gear.weapon??'',swapFace(state,pair.hand))}</span>`;b.classList.toggle('manual',pairMode(state)==='manual');}}
frameListeners.add(()=>{if(!started)return;const side=!!sideGun(state);pairButton();
  if(!pairNoted&&sideOpen(state)){pairNoted=true;let seen=false;try{seen=localStorage.getItem('zoo-garden-pair-note')==='1';localStorage.setItem('zoo-garden-pair-note','1');}catch{/* private mode: shown once per visit */}if(!seen&&inbox.announce({kind:'unlock',icon:'🔫',title:'Side slot unlocked!',text:'Put a gun in it from the bag or the shop: far targets get the gun, close ones the blade.',open:'bag'}))toast('Side slot unlocked! Put a gun in it from the bag or the shop: far targets get the gun, close ones the blade.','🔫');}
  if(!side){if(pair.hand==='side'){pair.settle(false);delete state.hand;world.showHand('main');pairButton();}return;}
  if(pairMode(state)!=='auto'||visiting||fishGame||pairClock()<pairHeldUntil)return;
  const chosen=world.selected?.kind==='enemy'?world.selected as Enemy:null,edge=pairTarget(world.position,chosen,world.enemies,e=>aggro(e as Enemy));
  if(Number.isFinite(edge)&&autoHand(pair.hand,edge)!==pair.hand)pairSwap(autoHand(pair.hand,edge));});
// The picture of a pet's guard (pet-guard-view.ts): pooled effects only, idle while nothing is in flight.
const petGuardView=new PetGuardView({fx:()=>world.fx,petModel:slot=>slot===0?world.companion:slot===1?world.companion2:null,hero:()=>world.position,creature:id=>world.enemies.find(e=>e.id===id),
  counter:shot=>combat.counterShot(shot),local:()=>!actionHandler||!!dungeonApi?.active,color:slot=>shotColor(M.ITEMS[M.companionId(state.gear,slot)??'']?.pet?.shot??'fire'),maxHp:()=>M.maxHp(state),t:(key,vars)=>t(key,vars),sound:kind=>tone(kind==='mend'?'magic':'pop'),
  // A Vault pet's guard carries the name of its own skill (dungeon-content.ts): the Bellows' Spark Shower, the Owl's Little Chime.
  label:slot=>{const skill=DUNGEON_PETS[petRoleId(M.companionId(state.gear,slot))??'']?.guard;return skill?t(PET_SKILLS[skill].name):undefined;}});
world.onPlayerShot=shot=>petGuardView.shotNear(shot);frameListeners.add(dt=>petGuardView.update(dt));
// Bond Surge (pet-surge.ts): the third hit of the chain makes a pet near you grow and fire its signature. Solo the
// simulation here decides; online the server does and its word arrives through applySurge. The view scales the pet's own model.
function surgeLocal(){return !actionHandler||!!dungeonApi?.active;}
const surgeView=new PetSurgeView({fx:()=>world.fx,petModel:slot=>slot===0?world.companion:slot===1?world.companion2:null,pen:slot=>slot===0?world.petPen:slot===1?world.petPen2:null,dog:()=>world.guardDogs,
  hero:()=>world.position,heroHeight:()=>HERO_MODEL_HEIGHT*(world.player?.scale.y||HERO_SCALE),eye:()=>world.camera?.position,color:slot=>shotColor(M.ITEMS[M.companionId(state.gear,slot)??'']?.pet?.shot??'fire'),creature:id=>world.enemies.find(e=>e.id===id),
  canSurge:()=>started&&!visiting&&(!!petShooter(0)||!!petShooter(1)||!!(world.guardDogs&&!fishGame&&!world.boarded&&dogMayToss(world.guardDogs.place,world.planet,world.position,!!world.interior))),
  fighting:()=>world.selected?.kind==='enemy',t:(key,vars)=>t(key,vars),toast:(message,icon)=>toast(message,icon),sound:kind=>tone(kind==='grow'||kind==='magic'?'magic':kind==='heavy'?'boom':kind==='zap'?'zap':'poof')});
surgeView.mount(document.querySelector<HTMLElement>('#hud .avatar'));frameListeners.add(dt=>surgeView.update(dt));
{const eliteView=new EliteView(world,(message,icon)=>toast(message,icon));world.eliteFrame=()=>eliteView.frame();} // elite roles on the normal planets (elite-view.ts)
const gestures=new GroundGestures({tap:(x,y)=>{if(placement)placeAt(x,y);else world.pointer(x,y);},walk:(x,y)=>{if(!placement)world.steer(x,y);},zoom:ratio=>{world.zoom=clampZoom(world.zoom*ratio,'pinch');world.resize();},stop:()=>{world.destination=null;world.route=[];world.selected=null;}});
/** The Strike chain's hits so far (which cut the next one makes), and the thin ground arc that marks the area of the explorer's own hit. */
let chainHit=-1,chainAt=-9;/** What a disguise skill draws at the moment it is cast, kept for its wind (castDisguise). */let castEffects:CombatEffect[]|null=null;const HIT_AREA_ARC={y:.14,life:.3,thick:.09,opacity:.5,from:1,to:1} as const;
// Swings become additive slash trails and area skills become expanding rings with sparks.
function showEffect(effect:CombatEffect){
  const fx=world.fx,at={x:effect.x,z:effect.z},up=Math.max(0,Math.min(8,effect.y??0)); // `up`: the height a cast from the air began at (air-cast.ts)
  if(effect.quiet)return; // a repeat tick of a cast already drawn (the whirlwind's hits)
  if(skillFx.disguises.play(effect))return;
  if(effect.kind==='toss'){world.guardDogs?.toss(effect);return;}
  if(effect.look==='boulder'&&effect.kind==='cast'){skillFx.boulders.throw(effect);return;}
  if(effect.look==='boulder'&&effect.kind==='ring'&&fx){const y=world.interior?0:Math.max(0,terrainHeight(world.environment.layout,at));fx.burst(at,{n:20,color:['#c96a3a','#f3b27a','#8b5034'],size:.25,speed:8,up:8,y:y+.2,life:.65,gravity:18});fx.ring(at,{color:effect.color,from:.3,to:effect.radius,life:.4,y:y+.12,thick:.25});return;}
  if(effect.look==='eyes'&&effect.kind==='beam'){skillFx.gaze(effect);return;}
  if(effect.look==='burn'){skillFx.burn(effect);return;}
  // Electric bursts keep the faint disc and rim at the exact blast radius, then crackle instead of the plain ring.
  if(effect.look==='shock'&&(effect.kind==='ring'||effect.kind==='impact')){if(fx&&effect.kind==='ring'&&effect.radius>=1.5){fx.ring(at,{color:effect.color,from:effect.radius,to:effect.radius,life:.42,y:.1,thick:1,opacity:.18});fx.ring(at,{color:'#d8f4ff',from:effect.radius,to:effect.radius*1.02,life:.42,y:.12,thick:.06,opacity:.9});}skillFx.shock(effect);return;}
  // The explorer's own swing: the blade's trail or the fist's wind shows the blow (weapon-trail.ts), so its arc is drawn
  // thin and low, as the mark of the area the hit covers. Other players' arcs stay the bold swoosh.
  const own=effect.kind==='arc'&&Math.hypot(effect.x-world.position.x,effect.z-world.position.z)<.5;
  if(own&&combat.edge.moves&&combat.busy){const n=world.time-chainAt<.3?chainHit+1:0;chainHit=n;chainAt=world.time;world.playerAttack(M.weaponStats(state).kind==='sword'?'sword':'fist',undefined,(n%3) as 0|1|2,n%3===2,{more:n%3<2});} // each hit of the Strike chain swings: first, second and third cut (fists: two jabs and an uppercut), the last one big
  if(fx&&own){fx.slash({...at,y:world.position.y},effect.facing??world.facing,effect.radius,effect.color,{...HIT_AREA_ARC,arc:effect.radius<=1.85?1.4:Math.min(6.2,effect.arc??2.2),y:HIT_AREA_ARC.y+up});return;}
  if(fx&&effect.kind==='arc'){const fist=effect.radius<=1.85;fx.slash(at,effect.facing??world.facing,effect.radius+.25,effect.color,fist?{arc:1.4,life:.15,thick:.4,y:.9+up}:{arc:Math.min(6.2,effect.arc??2.2),y:.9+up});return;}
  // An area hit also leaves a faint filled disc and a rim at its exact radius (skill-info.ts), so the player sees what the blast covered.
  if(fx&&effect.kind==='ring'&&effect.radius>=1.5){fx.ring(at,{color:effect.color,from:effect.radius,to:effect.radius,life:.3,y:.1+up,thick:1,opacity:.08});fx.ring(at,{color:effect.color,from:effect.radius,to:effect.radius*1.02,life:.3,y:.12+up,thick:.04,opacity:.6});}
  if(fx&&(effect.kind==='ring'||effect.kind==='impact')){fx.ring(at,{color:effect.color,from:.3,to:Math.max(.8,effect.radius),life:.3,y:.15+up,thick:.1,opacity:.75});fx.burst(at,{n:4,color:effect.color,glow:true,size:.1,speed:Math.min(6,effect.radius*1.4),up:2,y:.3+up,life:.35});return;}
  combatView.effect(effect);
}
function emitAction(action:Omit<GameAction,'x'|'z'|'facing'>){const value={...action,x:world.position.x,z:world.position.z,facing:world.facing};for(const listener of actionListeners)listener(value);}
function moveEnemy(target:Enemy,x:number,z:number){if(!Number.isFinite(x)||!Number.isFinite(z)||Math.hypot(target.x-x,target.z-z)>12||world.blocked(x,z))return;target.x=x;target.z=z;target.mesh.position.x=x;target.mesh.position.z=z;}
// Upgrade visuals in place when ready; playing and saved progress never wait on assets.
void refinedAssets.loadAll().then(() => world.applyRefinedAssets());
void spaceKit.load().then(() => world.applyRefinedAssets());
void cropKit.load();
// If the scenery kit arrived after the first build, rebuild while the title screen is still up.
// The village's fence, gates, blossom trees, stepping stones and bushes are made from the scenery kit when the world is built.
// A kit that arrives after Start (a slow phone network) is picked up by one rebuild at the next quiet moment at home.
let villageNeedsKit=!sceneryKit.ready;
if(!sceneryKit.ready)void sceneryKit.load().then(()=>{if(sceneryKit.ready&&!started){world.build(state.planet);world.refreshPlayer();villageNeedsKit=false;}});
frameListeners.add(()=>{if(!villageNeedsKit||!sceneryKit.ready||!started)return;if(world.planet!=='home'){villageNeedsKit=false;return;} // another planet: the next home build has the kit
  if(modal||visiting||flight||world.interior||fishGame||placement||dungeonApi?.active||world.enemies.some(e=>e.hp>0&&aggro(e)))return;
  villageNeedsKit=false;rebuildHomePresentation('home');world.refreshPlayer();});
// Models that only arrive after their retries (art-retry.ts) swap in without a reload; before Play a rebuild also brings in late trees.
// Files landing together are handled once per frame, each refreshing only what it dresses (late-art.ts).
KitLibrary.warmer=kit=>{void kit.warm(world.renderer,world.camera,world.scene);};
initArtNote();installSaveGuardUi(saveGuard);window.addEventListener('storage',e=>{if(e.storageArea===localStorage)saveGuard.external(e,activeKey());});const lateArt=new LateArtQueue();onArtLoaded(url=>lateArt.add(url));
frameListeners.add(()=>{const urls=lateArt.take();if(!urls.length)return;if(!started){world.build(state.planet);world.refreshPlayer();}else{world.refreshArt(urls);if(house.inside&&urls.includes(HOUSE_FILE))void house.house.view.refine();}if(urls.includes(KIT_FILES.fish)&&!fishGame)stockPonds();});

const sfx=new Sfx();
// Settings volume sliders (audio-settings.ts): effects preview with a click while dragging; letting go saves.
bindAudioSliders(app,(kind,value)=>{if(kind==='sfx'){sfx.volume=value;sfx.play('click');}},(kind,value)=>{void perform('settings',{settings:kind==='music'?{musicVolume:value}:{sfxVolume:value}}).then(()=>syncAudio(state.settings));});
function tone(kind: Sound = 'click', detune = 0) { try { sfx.volume = audioOf(state.settings).sfxVolume; sfx.play(kind, detune ? { detune } : undefined); } catch { /* before the mixer exists (early boot) a sound is simply skipped */ } }
const vibrate=(ms:number|number[])=>{try{if(audioOf(state.settings).vibrate&&matchMedia('(pointer: coarse)').matches&&world.fx?.buzzFree?.(ms)!==false)navigator.vibrate?.(ms);}catch{/* Optional. */}};
function save() { if(!started)return;if(persistence){persistence(state);return;}if(!saveGuard.canWrite(activeKey()))return;try { state.savedAt=Date.now();localStorage.setItem(activeKey(),JSON.stringify(contextGear.persisted(state)));saveGuard.wrote(activeKey(),state.savedAt);saveFailed=false;$('#save-status').textContent=t('● Saved on this device'); } catch { saveFailed=true;$('#save-status').textContent=t('○ Saving unavailable'); } }
// Keep at most three messages on screen (two on phones, where they also leave sooner); older ones fade out instead of stacking up the view.
const phoneScreen=matchMedia('(max-width: 600px), (max-height: 520px)');
const placeNotices=mountPlaceNotices(app,activeKey);
frameListeners.add(()=>placeNotices.sync(started&&!document.hidden));
function toast(message: string, icon='✨') {
  message=t(message);
  const stack=$('#toasts'),el=document.createElement('div');el.className='toast';el.innerHTML=`<span>${icon}</span><div>${esc(message)}</div>`;stack.append(el);
  const dismiss=(node:Element)=>{if(node.classList.contains('leaving'))return;node.classList.add('leaving');setTimeout(()=>node.remove(),300);};
  const live=Array.from(stack.children).filter(node=>!node.classList.contains('leaving'));const keep=phoneScreen.matches?2:3;for(const old of live.slice(0,Math.max(0,live.length-keep)))dismiss(old);
  setTimeout(()=>dismiss(el),phoneScreen.matches?2800:3800);
}
// Blender-rendered icons for crops, fish, gear, items, cooked food and dishes (item-icons.ts); decorations are drawn
// from their 3D models by the game. Emoji remain the fallback.
const iconUrl=(path:string)=>assetUrl(`icons/${path}`);
const missingIcons=new Set<string>();
function art(id:string,icon:string):string{
  if(Object.hasOwn(M.ITEMS,id)&&M.ITEMS[id].type==='decor'){const url=decorIcon(id);return url?`<img class="art-icon" src="${url}" alt="" draggable="false">`:icon;}
  const path=iconPath(id),dye=dyeIconClass(id);
  return path&&!missingIcons.has(id)?`<img class="art-icon${dye?' '+dye:''}" src="${iconUrl(path)}" alt="" draggable="false" data-id="${esc(id)}" data-fallback="${esc(icon)}">`:icon;
}
/** A small inline icon for ingredient lists and chips. */
const mini=(id:string)=>`<span class="mini-art">${art(id,M.ITEMS[id]?.icon??'✨')}</span>`;
document.addEventListener('error',event=>{const img=event.target;if(img instanceof HTMLImageElement&&img.dataset.fallback!==undefined){missingIcons.add(img.dataset.id??'');img.replaceWith(document.createTextNode(img.dataset.fallback));}},true);
const BUFF_WORDS:Record<string,string>={atk:'attack',def:'defense',haste:'attack speed',regen:'HP/s',speed:'speed',crit:'critical',xp:'XP',magnet:'loot magnet',luck:'luck',light:'light',fireres:'fire resistance',lifesteal:'life steal'};
function effectText(item:M.ItemDef){
  const parts=Object.entries(item.buff??{}).filter(([key])=>key!=='time'&&BUFF_WORDS[key]).map(([key,value])=>key==='magnet'||key==='light'?BUFF_WORDS[key]:key==='def'||key==='regen'?`+${value} ${BUFF_WORDS[key]}`:`+${Math.round(Number(value)*100)}% ${BUFF_WORDS[key]}`);
  const heal=item.heal?item.heal>=999?'Full heal':`Heals ${item.heal}`:'';
  if(!parts.length)return heal;
  return `${heal?`${heal} · `:''}${parts.slice(0,2).join(', ')}${parts.length>2?` +${parts.length-2} more`:''} for ${item.buff!.time}s`;
}
// Each place opens its panel with its own icon and colour band.
const DIALOG_LOOK:Record<string,[string,string]>={
  plant:['🌱','garden'],plot:['🌱','garden'],pen:['🐔','garden'],map:['🗺️','garden'],sell:['🧺','market'],shop:['🛍️','shop'],bag:['🎒','bag'],decor:['🏡','bag'],
  quests:['📖','journal'],upgrade:['💎','crystal'],chest:['📦','chest'],cook:['🍲','kitchen'],craft:['🔨','craft'],travel:['🚀','travel'],
  settings:['⚙️','calm'],help:['🧭','calm'],'fish-help':['🎣','water'],fishing:['🎣','water'],catch:['🐟','water'],death:['🌷','rose'],reset:['🌱','rose'],
};
function floating(text:string,x=world.position.x,z=world.position.z,style='item',rise=0) {world.fx?.text({x,y:rise,z},t(text),style);}
/** Gains are told where progress is tracked (gain-feed.ts has the rule): an item that moved a tracker row on ticks that row, any
    other item gets a line in the pickup list by the backpack, EXP and energy rise from their numbers on the hero plate. floating()
    above stays for action feedback (damage, level-ups, catches, warnings). */
const taskWatch=new TaskWatch(),gainFeed=initGainFeed({hud:$('#hud'),iconUrl:id=>Object.hasOwn(M.ITEMS,id)&&M.ITEMS[id].type==='decor'?decorIcon(id)||null:iconPath(id)&&!missingIcons.has(id)?iconUrl(iconPath(id)!):null,emoji:id=>M.ITEMS[id]?.icon??'✨',name:id=>t(M.ITEMS[id]?.name??id),phone:()=>phoneScreen.matches});
/** Sees the tracker rows (quest step, bounty, timed challenge) and ticks the ones that moved on (TaskWatch). Called by the HUD redraw and by each item gain. */
let watchedState:M.SaveState|null=null;
function watchTasks(q=progressEntries(state,'story')[0],folded=$('.tracker-stack').classList.contains('folded')){const now=performance.now(),p=state.progression,b=p.bounty,c=p.challenge;
  const fresh=!started||watchedState!==state;watchedState=state;if(fresh)taskWatch.reset(); // another save or profile: a baseline, not a tick
  const dq=taskWatch.see('quest',q&&!q.claimed?q.id:null,q?.progress??0,now),db=taskWatch.see('bounty',b&&!b.claimed?b.key:null,b?.progress??0,now),dc=taskWatch.see('chal',c&&!c.claimed?c.ends:null,c?.progress??0,now);
  if(fresh)return;if(dq)gainFeed.tick('quest',dq,folded);if(db)gainFeed.tick('bounty',db,folded);if(dc)gainFeed.tick('chal',dc,folded);}
function gainItem(id:string,count:number){if(!Object.hasOwn(M.ITEMS,id)||!(count>0))return;watchTasks();if(gainPlace('item',taskWatch.recent(performance.now()))==='pickups')gainFeed.pickup(id,count);}
function gainStat(kind:'xp'|'energy',amount:number){if(gainPlace(kind)==='stat')gainFeed.stat(kind,amount);}
/** Home clears bad effects (home-care.ts): a short sparkle and a toast. */
function cleansedFx(){world.fx?.burst({x:world.position.x,z:world.position.z},{n:18,color:['#ffffff','#bff7ff','#ffe9a8'],glow:true,size:.1,speed:3,up:4,y:1});toast('Cleansed! Bad effects wash away at home.','✨');}
function levelCheck(before:number) {if(state.level>before){const after=state.level;for(let level=before+1;level<=after;level++)emit('levelUp',{level});
  // Level-ups and milestones go to News (news-inbox-ui.ts); the old toasts and the Almanac chip only with "Show announcements as pop-ups" on.
  const report=reportLevelFor(before,after);const popups=inbox.announce(report?{kind:'report',icon:'📒',title:'Level {level}!',text:'Your level {level} report card is ready',params:{level:after},open:'insight'}:{kind:'level',icon:'🌟',title:'Level {level}!',text:'A little stronger, a little braver.',params:{level:after},open:'insight'});
  for(const l of M.milestonesBetween(before,after))inbox.announce({kind:'milestone',icon:'🏅',title:'Milestone: level {level}',text:'+{energy} energy and a moonstone. Onward, legend!',params:{level:l,energy:M.milestoneReward(l).energy.toLocaleString()},open:'bag'});
  // The Colossus wakes for an explorer from level 20 (colossus-sleep.ts): one News entry as it stirs.
  if(before<COLOSSUS_LEVEL&&after>=COLOSSUS_LEVEL)inbox.announce({kind:'other',icon:'🌋',title:'The Colossus stirs…',text:actionHandler||persistence?'From now on the Cinderpeak Colossus shows for you in Redrock Canyon at its daily hour.':colossusChoice()?'The Cinderpeak Colossus can wake for you now. Your choice at the stone hand still holds.':'The Cinderpeak Colossus can wake for you now, soothed. The stone hand shows what each choice pays.',open:'map'});
  if(popups){void loadInsight().then(()=>insight?.levelUp(before,after)).catch(()=>{});toast(`Level ${state.level}! A little stronger, a little braver.`,'🌟');for(const l of M.milestonesBetween(before,state.level))toast(t('Milestone: level {level}! +{energy} energy and a moonstone. Onward, legend!',{level:l,energy:M.milestoneReward(l).energy.toLocaleString()}),'🏅');}tone('level');world.burst(world.position.x,world.position.z,'#f5dc8f',35);levelFlash();}}
/** M sits beside N (attack): in a fight it does nothing, so a slip never opens the map; a hint shows once a minute. The minimap still opens it. */
let mapHintAt=0;function mapKeyHint(){const now=performance.now();if(now-mapHintAt<60000)return;mapHintAt=now;toast(t('The map opens after the fight (or tap the minimap).'),'🗺️');}
/** A level-up shows itself once, quietly: the EXP bar and the level badge flash gold (hud-ours.css), no pop-up. */
function levelFlash(){for(const el of [$('#xp-fill').parentElement,document.querySelector('#hud .level-badge')]){if(!el)continue;el.classList.remove('level-flash');void (el as HTMLElement).offsetWidth;el.classList.add('level-flash');el.addEventListener('animationend',()=>el.classList.remove('level-flash'),{once:true});}}
function change<T>(action:()=>T):T {const before=state.level;const result=action();levelCheck(before);save();updateHud();return result;}
/** Nothing holds the page: no panel, visit, cottage, flight, mode, placement or fishing, and the explorer stands. */
function freeNow(){return started&&!uiBlocked()&&!placement&&!visiting&&!fishGame&&state.hp>0&&!world.interior&&!dungeonApi?.active&&!ctfApi?.active&&!rescueApi?.active;}
function uiBlocked(){return !!modal||$('#hud').classList.contains('ctl-editing')||dialogOpen()||shipSequence?.busy||!!flight||arriving;}
function botActive(){return started&&!actionHandler&&!document.hidden&&!uiBlocked()&&!placement&&!world.interior&&world.planet==='home'&&state.hp>0;}
/** 'wardrobe' while the bag was opened from the bedroom wardrobe: it then lists only things to wear (house-stores.ts). */
let bagMode:'bag'|'wardrobe'='bag';
// A tap-through: the press that opened a dialog (a tap on the crystal, Attack beside the shop) must not also press the
// button that appears under the finger. A click inside a dialog counts only when its press began after the dialog opened;
// a keyboard's Enter or Space (detail 0) always counts.
let dialogAt=0,pressAt=0;addEventListener('pointerdown',()=>{pressAt=performance.now();},true);
function tapThrough(event:Event,button:Element){return (event as MouseEvent).detail>0&&pressAt<dialogAt&&!!button.closest('#dialog-layer');}
function openDialog(type:string,title:string,body:string,kicker='MAKE YOURSELF AT HOME',icon?:string) {
  // Information-only encounters never become a recurring modal. Functional menus stay available.
  if(type==='fish-help'){
    const reminder=t('Bring a fishing rod. Outfitters → Supplies → Rods & tools (ϟ {price}).',{price:M.shopPrice(state,'rod')??20});
    if(!placeNotices.first('fishing')){placeNotices.show('fishing',reminder,'🎣');return;}
    title='Fishing';kicker='';icon='🎣';body=`<p>${esc(t('Keep a fishing rod in your backpack to cast your line.'))}</p><p>${esc(reminder)}</p><button class="primary" data-action="shop-rod">${esc(t('Visit the outfitters'))}</button>`;
  }
  if(type==='cook'&&!M.kitchenOpen(state)&&!Tester.isTester(state)){placeNotices.show('kitchen-locked',t('Kitchen unlocks at level {level}.',{level:M.KITCHEN_LEVEL}),'🔒',true);return;}
  if(type==='well'&&(actionHandler||persistence)){placeNotices.show('well-shared','The hand is shared. The Colossus follows the server’s clock.','🪨',true);return;}
  if(type==='house-trophies'&&!(state.bosses??[]).length&&!(state.friends??[]).length){placeNotices.show('trophies-empty','Defeat bosses and rescue friends to fill this wall.','🏆',true);return;}
  $('#dialog').dataset.notice=type==='fish-help'?'intro':'';
  if(fishGame)endFishing();if($('#dialog-layer').hidden)tone('open');
  // Inside the cottage the stove, workbench, globe, wardrobe and mirror are their own places, not the village shops (house-stores.ts).
  const store=indoorStore(type,!!world.interior,bagMode==='wardrobe');if(store){title=store.title;kicker=store.kicker;icon=store.icon;body=purposeHtml(store)+body;}$('#dialog').dataset.station=store?type:'';setDock(type);
  if(!modal){lastFocused=document.activeElement as HTMLElement;dialogAt=performance.now();}const reopened=modal===type;modal=type;clearHeldInput();world.destination=null;world.route=[];
  const [defaultIcon,look]=DIALOG_LOOK[type]??['✨','garden'];$('#dialog').dataset.tone=look;$('#dialog-icon').innerHTML=localizeHtml(icon??defaultIcon);
  // Re-rendering the same panel (a tab, a purchase) keeps the reader's scroll position.
  const bodyNode=$('#dialog-body'),scroll=bodyNode.scrollTop,tab=bodyNode.querySelector('.panel-tabs .active')?.textContent;
  $('#dialog-title').textContent=t(title);$('#dialog-kicker').textContent=t(kicker);bodyNode.innerHTML=localizeHtml(body);foldLists(type,bodyNode);/* locked rows fold into one line (fold-lists.ts) */if(bodyNode.querySelector('[data-dz]'))void loadInsight().then(()=>insight?.fill(bodyNode)).catch(()=>{});$('#dialog-layer').hidden=false;$('#hud').inert=true;$('#world-labels').inert=true;
  bodyNode.scrollTop=reopened&&bodyNode.querySelector('.panel-tabs .active')?.textContent===tab?scroll:0;
  if(type==='shop'&&shopFocus)focusShopRow();
  $('.close-button').focus({preventScroll:true});
}
/** The outfitters opened from a hint (the fishing help): scrolls to that item's row and lights it for a moment. */
let shopFocus='';
function focusShopRow(){const id=shopFocus;shopFocus='';const row=$('#dialog-body').querySelector(`[data-action="buy"][data-item="${id}"]`)?.closest<HTMLElement>('.shop-item');if(!row)return;row.scrollIntoView({block:'center'});row.classList.add('shop-focus');setTimeout(()=>row.classList.remove('shop-focus'),2600);}
// The Mirror docks with 'trying-on' even before a preview (look-shop.ts), so closing always clears it: a later panel or confirmation must not inherit it.
function closeDialog(){if(modal)tone('close');if(modal===CARDS_DIALOG){modal='';welcomeCards.closed();}endTryOn();$('#dialog-layer').classList.remove('trying-on');modal='';bagMode='bag';$('#dialog-layer').hidden=true;$('#hud').inert=false;$('#world-labels').inert=false;lastFocused?.focus();clearHeldInput();}
/** The three save profiles on the title screen: name and level of each, or an empty slot for a new game. */
function profilePicker(){
  const cur=activeSlot();
  const items=Array.from({length:PROFILE_SLOTS},(_,i)=>{let s:M.SaveState|null=null;try{s=M.parseSave(localStorage.getItem(slotKey(i)));}catch{}
    return `<button type="button" data-action="profile" data-slot="${i}" class="${i===cur?'selected':''}" aria-pressed="${i===cur}"><b>${t('Profile')} ${i+1}</b><small>${s?`${esc(s.name)} · ${t('Level')} ${s.level}`:t('New game')}</small></button>`;}).join('');
  return `<fieldset class="profile-picker"><legend>${t('Choose a save profile')}</legend>${items}</fieldset>`;
}
/**
 * Pepper's thank-you after the first harvest (FIX-PLAN 4.6): the harvest action already gave the 10,000 energy and brought
 * her (friends.ts firstHarvestGift, the server runs the same); this is the moment. It waits a beat for the harvest burst
 * and for any open panel to close, so it never stacks on another dialog.
 */
function pepperGift(){const show=()=>{if(modal||!started){setTimeout(show,700);return;}tone('quest');openDialog('welcome',t('Your first harvest!'),`<p class="intro">${esc(t('Hi boss! I am Pepper, the village cook. What a lovely first harvest!'))}</p><p>${esc(t('Here are the village savings: 10,000 energy. Get strong, and bring our people home.'))}</p><div class="button-row"><button class="primary" data-action="close">${esc(t('Thank you, Pepper!'))}</button></div>`,t('YOUR COOK'),'🍳');};setTimeout(show,900);}
/** The three welcome cards of an untouched save (welcome-cards.ts); closing them in any way saves them as seen. */
const welcomeCards=initWelcomeCards({openDialog,closeDialog,modal:()=>modal||null,seen:()=>void perform('firstRunSeen',{id:'cards'},{quiet:true}),touch:isTouch,planets:()=>Object.keys(M.PLANETS).length,tone:kind=>tone(kind as Parameters<typeof tone>[0]),esc});
/** The feature modules (features.ts): one lazy chunk, asked for after the first played frame. `started` is told once they are mounted, so they hear it. */
let featuresAsked=false,startedAt=0,services:GameServices|undefined;
function loadFeatures(load:()=>Promise<typeof import('./features.ts')>=()=>import('./features.ts')){if(featuresAsked)return;featuresAsked=true;const ask=(again:boolean)=>void load().then(m=>m.mountFeatures(serviceHost,addPhrases)).then(mounted=>{if(services)return;services=mounted;emit('started',{});},error=>{console.error(error);if(again)setTimeout(()=>ask(false),8000);}),once=()=>{frameListeners.delete(once);ask(true);};frameListeners.add(once);} // a fetch that fails is tried once more, 8 s later
function retryFeatures(load?:Parameters<typeof loadFeatures>[0]){if(!services){featuresAsked=false;loadFeatures(load);}}
radio.ask=retryFeatures; // and once more when the player asks for something that needs them (the radio); mountFeatures mounts once however often it is asked
async function start() {setTimeout(()=>void loadInsight().catch(()=>{}),5000);/* the Almanac's chunk, once play is under way: its scores join the save's snapshots and a waiting report card is offered */settle();showTrimNote();await migrateDogStays();const name=$<HTMLInputElement>('#name-input').value.trim().slice(0,20)||state.name;if(name!==state.name)await perform('settings',{name});started=true;startedAt=performance.now();loadFeatures();$('#title-screen').hidden=true;$('#hud').hidden=false;const cards=welcomeCardsDue(state);if(cards)welcomeCards.show();welcomeBack??=initWelcomeBack({state:()=>state,newSave:(pending=>()=>pending)(state.welcome==='pending'),calm:()=>started&&!modal&&!uiBlocked()&&!placement&&!visiting&&!fishGame&&state.hp>0&&!fightNear(world.enemies,world.position.x,world.position.z,16)&&!dungeonApi?.active&&!ctfApi?.active&&!rescueApi?.active,colossusAsleep:()=>colossusLid(state.level)==='asleep',openDialog,closeDialog,modal:()=>modal||null,perform:(type,payload)=>perform(type,payload),toast:(text,icon)=>toast(text,icon),tone:kind=>tone(kind as Parameters<typeof tone>[0]),esc,saveKey:activeKey});world.readyTrail(()=>void compileAsyncSafe(world.renderer,world.scene,world.camera)); // warm the village's shaders off the first walk, and the weapon trail's off the first swing
  applyMovePad();save();updateHud();updateLabels();if(saved||!cards)toast(saved?t('Welcome back, {name}. Your garden missed you!',{name:state.name}):isTouch()?'Start small: tap a garden bed to plant your first carrot.':'Start small: click a garden bed to plant your first carrot.','🌱');showZone('Clover Village');}

/** Beds that ripened while the game was closed: the helper harvests and replants each once (helper.ts catchUp). */
async function helperCatchUp(){const r=actionHandler?await workPerform<ReturnType<typeof Helper.catchUp>>('helperCatchUp'):change(()=>applyGameAction(state,{type:'helperCatchUp',payload:{away:catchUpAway()}}) as ReturnType<typeof Helper.catchUp>);if(r&&(r.harvested.length||r.planted.length)){const text=t('While you were away, Bolt harvested {count} crops and planted {beds} beds.',{count:r.harvested.length,beds:r.planted.length});if(!welcomeBack?.absorb(text,'🤖'))setTimeout(()=>toast(text,'🤖'),2600);}}
/** The daily welcome-back card (welcome-back.ts, FIX-PLAN 5.2), set up when play starts. */
let welcomeBack:WelcomeBackApi|null=null;
/** The skill button's text nodes, looked up once (a selector per child per button, eight times a second, was a measurable slice of the HUD tick). */
const skillPartsOf=new WeakMap<HTMLElement,{kbd:Element;icon:Element;name:Element;cooldown:Element}>();
function skillParts(button:HTMLElement){let p=skillPartsOf.get(button);if(!p){p={kbd:button.querySelector('kbd')!,icon:button.querySelector('span')!,name:button.querySelector('small')!,cooldown:button.querySelector('.cooldown')!};skillPartsOf.set(button,p);}return p;}
function updateHud() {
  if(started)noteProgress(state,state.quest,world.lastZone,world.planet); // storyStep and place (game-events.ts)
  const known=new Set(world.state.discovered),discoveryCount=t('Discovered {count}/{total} planets',{count:known.size,total:Object.keys(M.PLANETS).length});
  if(setHtml($('#discovery-text'),`<strong>🔭 ${esc(world.state.name)}</strong><span>${esc(discoveryCount)}</span><small aria-hidden="true">${Object.entries(M.PLANETS).map(([id,planet])=>known.has(id as M.PlanetId)?planet.icon:'❔').join(' ')}</small>`)){$('#discovery-progress').setAttribute('aria-label',`${world.state.name} · ${discoveryCount} · ${t('Discovery log')}`);}
  $('#world').dataset.status=JSON.stringify({position:[+world.position.x.toFixed(2),+world.position.z.toFixed(2)],route:world.route.length,next:world.route[0]?[world.route[0].x,world.route[0].z]:null,visibility:document.visibilityState,modal,started,frameMs:Math.round(frameTime),drawCalls:world.renderer.info.render.calls});
  setText($('#player-name'),state.name);setText($('#level-text'),String(state.level));setText($('#energy'),t(state.energy.toLocaleString()));
  setWidth($('#hp-fill'),`${state.hp/M.maxHp(state)*100}%`);setText($('#hp-text'),t(`${Math.ceil(state.hp)} / ${M.maxHp(state)}`));setWidth($('#xp-fill'),`${state.xp/M.xpNeeded(state.level)*100}%`);
  updateQuickEat();
  placeFlags.update();goals.update(state); // plants a flag on arrival; the badge redraws only when a goal changes (goals-ui.ts)
  {const x=world.position.x,z=world.position.z;if(started&&world.state===state)tendCritters(world as unknown as CritterWorld,state,!actionHandler&&!visiting);applyCalm($('#hud'),calmHud(state,{fighting:fightNear(world.enemies,x,z),creatureNear:world.enemies.some(e=>e.hp>0&&Math.hypot(e.x-x,e.z-z)<10)}));} // the first minutes (first-run.ts)
  setText($('#xp-text'),`EXP ${Math.floor(state.xp)} / ${M.xpNeeded(state.level)}`);
  {const xpTitle=t(`${Math.floor(state.xp)} / ${M.xpNeeded(state.level)} experience`),xpNode=$('.experience');if(xpNode.getAttribute('title')!==xpTitle)xpNode.setAttribute('title',xpTitle);}
  // The deed of the story (story/play.ts) is the main goal; the old steps are side goals then, collected here too. Until the story has loaded, a solo page shows neither.
  const q=progressEntries(state,'story')[0],progress=q?.progress??0,deed=world.story?.tracker(),claim=$('#quick-claim');$('.quest-tracker').classList.toggle('waiting',!world.story&&!actionHandler&&!persistence&&performance.now()-startedAt<9000);
  setText($('#quest-chapter'),deed?.chapter??t(state.quest<M.QUESTS.length?`${state.quest+1} / ${M.QUESTS.length}`:'ONGOING'));setText($('#quest-icon'),deed?.icon??t(q?.icon??'🚀'));setText($('#quest-title'),deed?.title??t(q?.title??'A world of possibilities'));setText($('#quest-task'),deed?.task??t(q?`${q.title} · ${progress} / ${q.target}`:'Your next chapter awaits.'));setText($('#quest-count'),deed?'':t(q?`${progress}/${q.target}`:''));
  const walk=questTarget();$('#quest-summary').classList.toggle('can-walk',!!walk);document.body.classList.toggle('guide-low-level',state.level<COLOSSUS_BANNER_LEVEL);
  setWidth($('#quest-fill'),`${deed?deed.part*100:q?progress/q.target*100:100}%`);claim.hidden=!q?.complete;setText(claim,t(deed&&q?'Side goal: collect':'Collect your reward ✨'));{const ready=journalBadges(state).total,dot=$('#quest-dot'),journal=$('.top-actions [data-action="quests"]'),label=ready?t('Quest journal, {n} to claim',{n:ready}):t('Quest journal');dot.hidden=!ready&&!q?.complete;dot.classList.toggle('journal-count',ready>0);setText(dot,badgeCount(ready));if(journal.getAttribute('aria-label')!==label)journal.setAttribute('aria-label',label);}
  const skills=skillList(),bindings=keyboardBindings(state.settings.keyboardLayout);
  setText($('#movement-hint'),t(bindings.movement));
  {const journalTitle=t('Journal · {key}',{key:bindings.journal.toUpperCase()}),journalNode=$('.top-actions [data-action="quests"]');if(journalNode.getAttribute('title')!==journalTitle)journalNode.setAttribute('title',journalTitle);}
  document.querySelectorAll<HTMLButtonElement>('.skill').forEach((button,i)=>{const skill=skills[i];if(i===3){const cluster=button.parentElement!,four=!!skill&&airOn();if(cluster.classList.contains('toes-4')!==four)cluster.classList.toggle('toes-4',four);}if(button.hidden===!!skill)button.hidden=!skill;if(!skill)return;const key=controls.label(`skill${i}` as KeyAction)||bindings.skills[i].toUpperCase();const parts=skillParts(button);setText(parts.kbd,key);{const art=skillArt(skill.name,movesOn());if(art)setHtml(parts.icon as HTMLElement,art);else setText(parts.icon,t(skill.icon));}setText(parts.name,t(skill.name));const aria=t(`${key} ${t(skill.name)}`);if(button.getAttribute('aria-label')!==aria)button.setAttribute('aria-label',aria);const tip=currentSkillTip(i);if(button.title!==tip)button.title=tip;/* in the air a move's button shows its air form's cooldown */const airForm=!!airLook&&movesOn()&&!!moveAt(i),left=airForm?airCooldowns[i]:cooldowns[i],whole=airForm?airDurations[i]:skillDurations[i];button.classList.toggle('air-form',airForm);if(readyAir[i]===airForm&&readyWas[i]>0&&left<=0){button.classList.remove('ready-pop');void button.offsetWidth;button.classList.add('ready-pop');tone('ready');}readyWas[i]=left;readyAir[i]=airForm;button.classList.toggle('on-cooldown',left>0);setText(parts.cooldown,t(left>0?Math.ceil(left).toString():''));skillPip(button,state.gear.disguise?0:M.skillLevel(state,i));const cd=`${left/whole*100}%`;if(button.style.getPropertyValue('--cooldown')!==cd)button.style.setProperty('--cooldown',cd);});
  setHtml($('#buff-bar'),localizeHtml(M.activeBuffs(state).map(b=>`<span title="${esc(b.description)}">${b.icon} ${esc(b.name)} <b>${Math.ceil(b.remaining)}s</b></span>`).join('')+Object.entries(combat.statuses).filter(([,t])=>t>0).map(([name,left])=>{const chip=BUFF_CHIPS[name];return `<span class="skill-buff">${chip?.icon??'✨'} ${esc(t(chip?.name??name))} <b>${Math.ceil(left)}s</b></span>`;}).join('')+homeChip(world.homeRecovering&&!visiting,t('Home: fast recovery'))));
  setHtml($('#environment-bar'),localizeHtml(world.environmentStatus().map(e=>`<span>${e.icon??''} ${esc(e.label)} <b>${esc(String(e.value))}</b></span>`).join('')));
  const dark=$('#darkness');dark.hidden=!world.darknessActive()||!started;
  // Target frame and boss bar (hud-combat.ts). While a fight is near (or on a phone in the wild) the trackers fold into one chip.
  const hud=app,shown=combatHud.panels(world.enemies,world.selected,world.position.x,world.position.z,started,world.time);hud.classList.toggle('boss-on',shown.boss);hud.classList.toggle('target-on',shown.target);
  const fight=fightNear(world.enemies,world.position.x,world.position.z);if(fight&&!wasFight&&trackerMode==='open')trackerMode='auto';wasFight=fight;
  const folded=trackerMode==='fold'||trackerMode==='auto'&&(fight||shown.boss||viewWidth()<600&&(state.planet!=='home'||world.lastZone!=='Clover Village'));
  $('.tracker-stack').classList.toggle('folded',folded);$('#tracker-chip').hidden=!folded;
  const one=oneGoal(state),bounty=one?undefined:progressEntries(state,'bounties')[0];$('#bounty-tracker').hidden=!bounty; // one goal at a time on a new save (first-run.ts oneGoal)
  if(bounty){$('#bounty-title').textContent=t(bounty.title);$('#bounty-task').textContent=t(`${bounty.title} · ${bounty.progress}/${bounty.target}`);$('#bounty-count').textContent=t(bounty.claimed?'✓':`${bounty.progress}/${bounty.target}`);}
  const chal=one?null:challenges.view();renderChallenge($('#challenge-tracker'),chal);setText($('#chip-chal'),chal?chal.chip:'');keysGuide.render(state.settings.keyboardLayout,getLanguage(),airOn()?spaceKey:undefined,controls.customKeys(),started);
  if(folded){$('#chip-quest').textContent=deed?`${deed.icon} ${deed.count}`:t(q?`${q.icon} ${progress}/${q.target}`:'🚀');$('#chip-bounty').textContent=t(bounty?`🎯 ${bounty.progress}/${bounty.target}`:'');}
  watchTasks(q,folded||!!deed); // a row that moved on ticks (gain-feed-ui.ts)
  // Light pools cut holes in the darkness; a lamp behind the perspective camera would project mirrored, so it is skipped.
  if(!dark.hidden){const holes=world.lightSources().flatMap(light=>{const p=world.screen(light.x,.7,light.z),edge=world.screen(light.x+light.radius,.7,light.z);return p.front?[`radial-gradient(circle ${Math.abs(edge.x-p.x)}px at ${p.x}px ${p.y}px, transparent 65%, black 100%)`]:[];});
    // Creatures' glowing eyes show through small holes outside the light (C8).
    for(const g of world.eyeGlints()){const p=world.screen(g.x,g.y,g.z),edge=world.screen(g.x+g.radius,g.y,g.z);if(p.front)holes.push(`radial-gradient(circle ${Math.max(18,Math.abs(edge.x-p.x))}px at ${p.x}px ${p.y}px, transparent 45%, black 100%)`);}
    dark.style.maskImage=holes.join(',');dark.style.maskComposite='intersect';}

  updatePrompt();
}
// The context button (action-prompt.ts): a verb and an icon per thing, a short fade+slide in and out, and a target that stays
// put while walking past others. The DOM is written only when the label changes. The prompt stays one short line so the biggest
// tappable thing on a phone stays small. A ground ring (sharing the selection ring's mesh data) marks the thing it refers to.
const promptFocus=new PromptFocus<Entity>();let promptAt=0,promptKey='',promptShown='',promptHide=0,focusRing:Mesh|null=null;
const promptGap=(e:Entity)=>interactGap(e,world.position.x,world.position.z,world.facing),promptReach=(e:Entity)=>world.inReach(e);
/** The thing the button refers to while it shows (F and the button act on it), else null. */
function promptTarget(){return promptKey?promptFocus.target:null;}
function updatePrompt(){
  const now=performance.now(),dt=Math.min(.5,(now-promptAt)/1000),box=$('#context-prompt');promptAt=now;
  if(!started||modal){promptFocus.reset();promptKey='';if(promptShown||!box.hidden){promptShown='';clearTimeout(promptHide);box.hidden=true;box.classList.remove('leaving');}placeFocusRing(null);attackFace('','');return;}
  const e=promptFocus.step(dt,world.nearest()??null,promptReach,promptGap);let key='',icon='',text='';
  if(e){const plot=e.kind==='plot'?world.state.plots[e.index!]:undefined,aid=(e as Entity&{activity?:string}).activity,act=aid?activity(aid):undefined; // house things carry their own verb (house-activities.ts)
    const l=promptLabel(e,{plot:e.kind!=='plot'?undefined:!plot?.crop?'empty':M.cropProgress(plot)===1?'ripe':'growing',ready:e.kind==='animal'&&M.readyAnimals(state).some(a=>a.uid===e.animalUid),verb:act?{icon:act.icon,text:act.verb}:undefined});
    icon=l.icon;text=t(l.text,{name:t(e.name)});key=icon+'|'+text;}
  promptKey=key;
  // Attack shows the thing's icon while a fresh press would use it. On a touch screen where the Attack button is shown, the big
  // green button gives way to a small quiet label (hud-first.css .quiet: no tap target of its own) that says what Attack will do,
  // and it shows only then; tapping the thing itself still uses it (world.select). Indoors and on a new save's calm HUD (no Attack
  // button) and with a mouse, the big button stays.
  const use=!!key&&e!.kind!=='enemy'&&attackUses(true);attackFace(use?icon:'',use?text:'');
  const quiet=!!key&&coarsePointer.matches&&attackShown(),show=quiet?(use?key+'|q':''):key;
  if(show!==promptShown){const was=promptShown;promptShown=show;clearTimeout(promptHide);
    if(show){setText($('#interact-icon'),icon);$('#context-prompt kbd').dataset.icon=icon;/* touch shows the icon in the key's circle */setText($('#interact-text'),text);box.classList.toggle('quiet',quiet);box.classList.remove('leaving');if(box.hidden)box.hidden=false;else if(was)box.classList.remove('swap'),void box.offsetWidth,box.classList.add('swap');}
    else{box.classList.add('leaving');promptHide=window.setTimeout(()=>{if(!promptShown){box.hidden=true;box.classList.remove('leaving');}},170);} // fades out (hud-first.css), then leaves the layout
  }
  placeFocusRing(key?e:null);
}
const coarsePointer=globalThis.matchMedia?.('(pointer: coarse)')??{matches:false};
/** The Attack button (or the old pad's ⚔) is on screen. Read on the HUD tick only while there is a thing to use: the layout is already fresh then (measureHud follows). */
function attackShown(){const pad=document.querySelector<HTMLElement>('#hud .attack-pad'),dpad=document.querySelector<HTMLElement>('#touch-controls [data-action="attack"]');return !!(pad&&pad.offsetWidth>0)||!!(dpad&&dpad.offsetWidth>0);}
/** The marker on the ground under the button's thing: outdoors only (the house has its own highlight), not under creatures (their own marker) or ponds. */
function placeFocusRing(e:Entity|null){
  const show=!!e&&!world.interior&&e.kind!=='enemy'&&!e.pond&&!(world.ring.visible&&world.selected===e);
  if(show&&!focusRing){focusRing=new Mesh(world.ring.geometry,world.ring.material);focusRing.rotation.x=-Math.PI/2;focusRing.renderOrder=world.ring.renderOrder;world.scene.add(focusRing);}
  if(!focusRing)return;if(focusRing.parent!==world.scene)world.scene.add(focusRing);
  if(focusRing.visible!==show)focusRing.visible=show;
  if(show){const s=e!.kind==='plot'?e!.radius*.9:e!.radius;if(focusRing.position.x!==e!.x||focusRing.position.z!==e!.z)focusRing.position.set(e!.x,.1,e!.z);if(focusRing.scale.x!==s)focusRing.scale.setScalar(s);}
}
/** F and the button: the thing the button shows when it is still in reach, else the old nearest pick. */
function interactPrompted(){const e=promptTarget();if(e&&world.inReach(e)){world.select(e);return true;}return world.interactNearest();}
// Attack is also the "use" button (attack-intent.ts): a hostile creature targeted or in reach > the usable thing the context
// button shows > a swing. Only a fresh press uses, never a held one, and not within half a second of the last swing.
let lastSwingAt=-Infinity,lastUseAt=-Infinity;
/** A living creature is targeted, or one is within the weapon's reach. No allocation: it runs on the HUD tick. */
function hostileNear(){const s=world.selected;if(s?.kind==='enemy'&&(s as Enemy).hp>0)return true;const w=M.weaponStats(state),x=world.position.x,z=world.position.z;
  for(const e of world.enemies)if(e.hp>0&&e.mesh.visible&&Math.hypot(e.x-x,e.z-z)<=attackRange(w,e.radius)+.5)return true;return false;}
function attackUses(fresh:boolean){const p=promptTarget(),sinceSwing=(performance.now()-lastSwingAt)/1000;return !!p&&p.kind!=='enemy'&&world.inReach(p)&&attackIntent({fight:world.lesson?.fight(sinceSwing),hostile:hostileNear(),usable:true,fresh,sinceSwing})==='use';} // in a fight Attack never uses (WP17)
/** A press of Attack (or F) that uses the thing beside the explorer instead of swinging: true when it was taken (the caller must not swing). */
function useInstead(fresh:boolean){if(!started||uiBlocked()||!attackUses(fresh))return false;const now=performance.now();if(now-lastUseAt>400){lastUseAt=now;interactPrompted();}return true;} // a phone's late duplicate click of the same press is swallowed
/** F on a PC: the same priority as the phone's Attack. Classic rules (jumping off): F never swings at nothing; it picks the nearest creature to walk to and fight. */
function fKey(code:string){
  if(useInstead(!world.jump?.airborne))return;
  const hostile=hostileNear(),pick=()=>{const n=world.nearest();if(n?.kind==='enemy'){world.select(n);return true;}return false;};
  if(!airOn()){if(hostile)basicAttack();else pick();return;}
  if(world.jump?.airborne||hostile||!pick())attackDown('key:'+code);else attackHold.down('key:'+code); // F chose a creature (the explorer walks to it and attacks): holding F on is the hold too
}
/** The Attack button's face: the thing's icon while a press would use it, the fist otherwise (hud-first.css cross-fades). Written only on change. */
let padUse='';
function attackFace(icon:string,label:string){const key=icon?icon+'|'+label:'';if(key===padUse)return;padUse=key;
  const pad=document.querySelector<HTMLElement>('#hud .attack-pad');if(pad){let face=pad.querySelector<HTMLElement>('.ap-use');if(!face){face=document.createElement('span');face.className='ap-use';face.setAttribute('aria-hidden','true');pad.append(face);}
    if(icon)face.textContent=icon;pad.classList.toggle('use',!!icon);pad.setAttribute('aria-label',icon?label:t('Basic attack'));}
  const dpad=document.querySelector<HTMLElement>('#touch-controls [data-action="attack"]');if(dpad){dpad.textContent=icon||'⚔';dpad.setAttribute('aria-label',icon?label:t('Basic attack'));}}
// The zone banner is outlined text with a difficulty chip and no card (C2): it plays once for 2.8 s and never blocks taps.
let zoneTimer=0;
function showZone(name:string,ahead?:boolean,quiet?:boolean) {if(quiet){$('#zone-name').textContent=t(name);return;}const info=zoneInfo(name,state.planet),banner=$('#zone-banner');if(!ahead)$('#zone-name').textContent=t(name);$('#banner-name').textContent=t(name);$('#banner-detail').textContent=t(info.detail);$('#banner-chip').textContent=t(info.chip);banner.classList.remove('show');void banner.offsetWidth;banner.classList.add('show');clearTimeout(zoneTimer);zoneTimer=window.setTimeout(()=>banner.classList.remove('show'),2800);}
world.onZone=showZone;
const labelNodes=new Map<string,HTMLElement>();
// Labels sit just above each model's real top. Heights are measured once per
// model, and again when a Blender model replaces the procedural placeholder.
const labelHeights=new WeakMap<object,{asset:unknown;height:number}>(),labelBox=new Box3();
function labelHeight(e:Entity){
  const asset=e.mesh.userData.refinedAsset,cached=labelHeights.get(e.mesh);if(cached&&cached.asset===asset)return cached.height;
  labelBox.setFromObject(e.mesh);const height=Number.isFinite(labelBox.max.y)?Math.min(8,labelBox.max.y+.15):3.3;
  labelHeights.set(e.mesh,{asset,height});return height;
}
// Place names are pinned to one point on their building (wy above it, back towards the pond's far edge) and re-projected every
// frame with no clamping or nudging, so they never slide around. A label that would leave the screen, sit under a HUD panel or
// cover a more important label fades out where it is instead of moving. 'covered' is decided 8 times a second, the rest per frame.
interface LabelAnchor {e:Entity;wy:number;back:number;dx:number;centre:boolean;w:number;h:number;covered:boolean;off:boolean;tf?:string}
const labelAnchors=new Map<string,LabelAnchor>();
let hudPanels:{left:number;right:number;top:number;bottom:number}[]=[];
let hudFresh=false;
function measureHud(){hudPanels=[];document.querySelectorAll('#hud .player-card,#hud .top-actions,#hud .tracker-stack,#pickup-feed,#keys-guide,#hud .minimap,#boss-bar,#target-frame,#hud .skills,#hud .attack-pad,#hud .jump-pad,#hud .quick-eat[data-ctl-placed],#hud .home-button,#context-prompt,#touch-controls,#movement-joystick').forEach(node=>{const r=node.getBoundingClientRect();if(r.width&&r.height)hudPanels.push(r);});}
/** The label's screen box at its anchor: bottom centre for buildings, centre for the small crop marks. */
function labelRect(a:LabelAnchor){const p=world.screen(a.e.x+a.dx,a.wy,a.e.z-a.back),top=p.y-(a.centre?a.h/2:a.h);return {x:p.x,y:p.y,front:p.front,left:p.x-a.w/2,right:p.x+a.w/2,top,bottom:top+a.h};}
const smallLabels=()=>viewWidth()<=600||viewHeight()<=520;
const boxesMeet=(a:{left:number;right:number;top:number;bottom:number},b:{left:number;right:number;top:number;bottom:number})=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
/** True when a box touches none of the HUD panels (measureHud). */
const clearOfHud=(r:{left:number;right:number;top:number;bottom:number},panels:typeof hudPanels)=>!panels.some(p=>boxesMeet(p,r));
function updateLabels() {
  if(!started)return;
  if(hudFresh)hudFresh=false;else measureHud();const near=promptTarget(),candidates:{a:LabelAnchor;rank:number;distance:number}[]=[],active=new Set<string>();
  // Ripe crops wear happy faces now, so only the nearest ripe bed carries the 👆 badge: a full ripe garden no longer shows a badge over every crop.
  let nearestRipe:object|null=null;{let best=Infinity;for(const e of world.entities){if(e.kind!=='plot')continue;const plot=world.state.plots[e.index!];if(!plot?.crop||M.cropProgress(plot)<1)continue;const d=Math.hypot(e.x-world.position.x,e.z-world.position.z);if(d<best){best=d;nearestRipe=e;}}}
  for(const e of world.entities){
    if(!e.mesh.visible&&(e.kind==='decoration'||e.kind==='plot'))continue; // lifted for a move (decor-move.ts): its ghost speaks for it
    const distance=Math.hypot(e.x-world.position.x,e.z-world.position.z);
    let text=t(e.name),icon=e.icon,y:number,back=0,dx=0,centre=e.kind==='plot',className='world-label',rank=2,reach=world.selected===e?30:11,aria='',spot:ReturnType<typeof house.house.labelAt>;
    if(e.kind==='plot'){
      // Compact crop labels (reference 29/09, RG-05): a ready badge or a 22x5 growth bar on the bed's front edge, nothing on
      // empty beds (the context button says "Plant a seed"); the seconds left are only in the bed panel.
      const plot=world.state.plots[e.index!];if(!plot?.crop)continue;const progress=M.cropProgress(plot);y=.12;back=-.88*M.BED_SCALE;reach=22;text='';
      if(progress>=1&&e!==nearestRipe)continue;if(progress>=1){({y,back}=cropBadgeAnchor(plot.crop,M.CROP_SCALE));icon='👆';className+=' plot-label ready';rank=1;aria=`${t(M.CROPS[plot.crop].name)} ready to harvest in garden bed ${e.index!+1}`;}
      else{icon=`<b style="width:${Math.round(progress*100)}%"></b>`;className+=' plot-label growing';rank=3;aria=`${t(M.CROPS[plot.crop].name)} growing in garden bed ${e.index!+1}, ${Math.ceil((1-progress)*M.cropDuration(plot)/1000)} seconds left`;}
    }else if(e.kind==='fish'&&e.pond){
      if(fishGame&&fishPond===e)continue;y=.35;back=e.pond.rz*1.02;
    }else if(e.kind==='enemy')continue; // Creature HP bars take their own path (hud-combat.ts), which never drops a bar.
    // Indoors each label sits low on the middle of the thing it names, which is also its tap box (house-hotspots.ts); phones show nearer ones only.
    else if(world.interior&&(spot=house.house.labelAt(e))){y=spot.y;back=e.z-spot.z;dx=spot.x-e.x;centre=true;reach=smallLabels()?6:30;if(house.hovered()===e)className+=' hover';}
    else y=labelHeight(e);
    if(distance>reach)continue;
    // The place the context button points at, or the selected one, always wins and is highlighted.
    if(e===near||e===world.selected){rank=0;if(e.kind!=='plot')className+=' near';}
    let label=labelNodes.get(e.id);
    if(!label){label=document.createElement('div');label.dataset.entity=e.id;label.setAttribute('role','img');labelNodes.set(e.id,label);$('#world-labels').append(label);}
    const html=localizeHtml(e.kind==='plot'?`<span>${icon}</span>`:`<span>${icon}</span>${esc(text)}`);let a=labelAnchors.get(e.id);
    if(label.className!==className){label.className=className;if(a)a.w=0;}
    if(label.innerHTML!==html){label.innerHTML=html;if(a)a.w=0;}
    {const al=t(e.kind==='plot'?aria:text);if(label.getAttribute('aria-label')!==al)label.setAttribute('aria-label',al);}if(label.hidden!==!!modal)label.hidden=!!modal;
    if(!a){a={e,wy:y,back,dx,centre,w:0,h:0,covered:false,off:false};labelAnchors.set(e.id,a);}
    a.e=e;a.wy=y;a.back=back;a.dx=dx;a.centre=centre;if(!a.w){a.w=label.offsetWidth;a.h=label.offsetHeight;}
    active.add(e.id);candidates.push({a,rank,distance});
  }
  for(const[id,node]of labelNodes)if(!active.has(id)){node.remove();labelNodes.delete(id);labelAnchors.delete(id);}
  // Nearest and most important labels win; a label that would cover one of them fades out (it is never moved).
  candidates.sort((p,q)=>p.rank-q.rank||p.distance-q.distance);
  const placed:ReturnType<typeof labelRect>[]=[],cap=world.interior&&smallLabels()?5:Infinity; // a phone indoors shows the five nearest things at most
  for(const c of candidates){const r=labelRect(c.a);c.a.covered=placed.length>=cap||placed.some(o=>boxesMeet(o,r));if(!c.a.covered&&labelShows(r))placed.push(r);}
  positionLabels();
}
/** On screen in full and clear of the HUD panels. */
const labelShows=(r:ReturnType<typeof labelRect>)=>r.front&&r.left>=2&&r.right<=viewWidth()-2&&r.top>=2&&r.bottom<=viewHeight()-2&&!hudPanels.some(p=>boxesMeet(p,r));

/** Re-project the labels after each render so they move in step with the camera instead of trailing it. */
let labelFrame=0;
function positionLabels(){
  const discovery=$('#discovery-progress'),point=world.screen(2.6,2.7,14.5);
  const hide=!started||world.planet!=='home'||Math.hypot(world.position.x-2.6,world.position.z-14.5)>16||!point.front||!!modal||!!world.interior; // indoors the well is out of sight
  if(discovery.hidden!==hide)discovery.hidden=hide; // writes only on change: each one dirties style for the whole HUD
  // Its rect comes from the left/top it is given plus the cached size (translateX(-50%) centres it): no layout read per frame.
  let pill={left:0,right:0,top:0,bottom:0};
  if(!discoveryObserver){discoveryObserver=new ResizeObserver(([e])=>{const b=e.borderBoxSize?.[0];discoverySize.w=b?b.inlineSize:(e.target as HTMLElement).offsetWidth;discoverySize.h=b?b.blockSize:(e.target as HTMLElement).offsetHeight;});discoveryObserver.observe(discovery,{box:'border-box'});}
  if(!discovery.hidden&&discoverySize.w){const width=discoverySize.w,left=Math.max(width/2+8,Math.min(viewWidth()-width/2-8,point.x)),top=Math.max(90,Math.min(viewHeight()-discoverySize.h-8,point.y));pill={left:left-width/2,right:left+width/2,top,bottom:top+discoverySize.h};const l=left.toFixed(1)+'px',tp=top.toFixed(1)+'px';if(discovery.style.left!==l){discovery.style.left=l;discovery.style.bottom='auto';}if(discovery.style.top!==tp)discovery.style.top=tp;}
  // Never over the fight buttons, the stick or any other HUD panel (phones): hide it while they meet.
  const vis=!discovery.hidden&&discoverySize.w>0&&clearOfHud(pill,hudPanels)?'':'hidden';if(discovery.style.visibility!==vis)discovery.style.visibility=vis;
  combatHud.frame(world.enemies,world.selected,world.position.x,world.position.z,!started||!!modal||!!world.interior);
  if(!started||modal)return;
  // Labels more than ~9 m away re-project every other frame (alternating halves): a one-frame lag is invisible on something that far, and each projection costs.
  labelFrame^=1;let li=0;
  for(const [id,a] of labelAnchors){
    if(((li++^labelFrame)&1)&&Math.abs(a.e.x-world.position.x)+Math.abs(a.e.z-world.position.z)>9)continue;
    const node=labelNodes.get(id);if(!node)continue;const r=labelRect(a),off=a.covered||!labelShows(r);
    const tf=`translate(${r.x.toFixed(1)}px,${r.y.toFixed(1)}px) translate(-50%,${a.centre?'-50%':'-100%'})`;if(!off&&a.tf!==tf){a.tf=tf;node.style.transform=tf;} // a hidden label stays put: no style work for it
    if(off!==a.off){a.off=off;node.toggleAttribute('data-off',off);}
  }
}
/** The explorer is in the wilds or off home: the workers' harvest goes to the house chest (delivery.ts). */
function explorerOut(){return explorerAway(world.planet,world.position.x,world.position.z);}
/** Helpers only work at home while the explorer is on this planet: the catch-up right after a trip (another planet or a visit) is work done while away, so it goes to the chest too. */
let tripBackUntil=0,tripSeen=false;
function catchUpAway(){return explorerOut()||Date.now()<tripBackUntil;}
/** perform() for the workers' jobs: tells the rules whether the explorer is out (the server uses its own pose). */
function workPerform<T=any>(type:string,payload:Record<string,unknown>={}){return perform<T>(type,CATCH_UP_ACTIONS.has(type)?{...payload,away:catchUpAway()}:WORK_ACTIONS.has(type)?{...payload,away:explorerOut()}:payload,{quiet:true});} // the helpers act by themselves: a refused job is logged, never toasted
/** A save from before the 24-bed cap lost its extra beds (model.ts trimGarden): say once what came back. */
function showTrimNote(){const n=state.gardenTrim;if(!n)return;void perform('ackTrim');setTimeout(()=>toast(t('Your garden now holds {max} beds: {beds} extra beds were refunded for ϟ {energy}.',{max:M.MAX_PLOTS,beds:n.beds,energy:n.energy})+(Object.keys(n.items).length?' '+t('Their crops are in your bag.'):''),'🌱'),1800);}
/** Harvest orbs fly to the bag, or into the chest when the harvest is stored there (never across the map). */
/** Whether a gain effect shows now: the workers' only outdoors in the home village, the explorer's own always (work-effects.ts). */
function gainShows(source:GainSource){return showsGain(source,{planet:world.planet,indoors:!!world.interior,away:explorerOut()});}
/** Where collected orbs fly: to whoever collected them. A helper's find goes to the helper (it carries it home), never across the yard to the explorer. */
function orbTarget(by?:{x:number;z:number}){if(by){const at=world.position.clone().set(by.x,.9,by.z);return ()=>at;}if(!explorerOut())return ()=>world.position;const c=world.entities.find(x=>x.kind==='chest'),at=world.position.clone().set(c?.x??0,0,c?.z??0);return ()=>at;}
/**
 * The harvest beat, after the reference (feel-rules.ts HARVEST): a pulse ring on the bed, sparkles and "+1 <crop>"
 * at once; the crop card flies in an arc to whoever collected it (orbTarget: the explorer, or the helper who picked
 * it); "+N XP" pops over the collector as it lands, with a soft chime. About 0.85 s in all.
 */
function harvestBurst(index:number,crop:M.CropId,source:GainSource='own',by?:{x:number;z:number}){
  if(!gainShows(source))return;const e=world.entities.find(x=>x.kind==='plot'&&x.index===index);if(!e)return;
  const fx=world.fx,target=orbTarget(source==='worker'?by:undefined),R=HARVEST.ring;
  fx?.ring({x:e.x,z:e.z},{color:R.color,from:R.from,to:R.to,life:R.life,y:.3,thick:.22});
  fx?.burst({x:e.x,z:e.z},{n:10,color:['#9be36f','#ffe66d','#ffffff'],glow:true,speed:3,up:5,y:.4});
  fx?.orbs({x:e.x,z:e.z},2,'#7ff0ff',target); // XP motes home in on the collector too
  world.cropCards?.aim(e.x,e.z,()=>{const p=target();return {x:p.x,y:(p.y||0)+.9,z:p.z};});
  gainItem(crop,1);tone('harvest');
  const xp=M.CROPS[crop].xp,startedIn=world.root;
  setTimeout(()=>{if(world.root!==startedIn)return;gainStat('xp',xp);tone('pop');},HARVEST.xpDelay*1000); // as the motes land
}
function plantBurst(index:number,source:GainSource='own'){if(!gainShows(source))return;const e=world.entities.find(x=>x.kind==='plot'&&x.index===index);if(e)world.fx?.burst({x:e.x,z:e.z},{n:6,color:['#8a5a3a','#6a3f2a'],size:.1,speed:2,up:3,y:.25});}
/** Ripe tap: harvest every ripe bed in the garden (the user's rule; the reference stops at 5 m), nearest first, 140 ms apart, then one summary toast. */
async function harvestNearby(index:number){
  // Hold the beds themselves: storing a bed meanwhile shifts the indices.
  const harvestingState=state,beds=M.ripeNearby(state,index).map(i=>({...M.bedPosition(state,i),generation:state.plots[i].generation,crop:state.plots[i].crop,plantedAt:state.plots[i].plantedAt}));let gathered=0,last:M.CropId|null=null;
  beds.forEach((bed,n)=>{const run=async()=>{
    if(state!==harvestingState||visiting||world.planet!=='home')return;
    const i=state.plots.findIndex((plot,i)=>{const p=M.bedPosition(state,i);return p.x===bed.x&&p.z===bed.z&&plot.crop===bed.crop&&plot.generation===bed.generation&&plot.plantedAt===bed.plantedAt;}),crop=i<0?null:await perform<M.CropId>('harvest',{index:i});
    if(state!==harvestingState||visiting||world.planet!=='home')return;
    if(crop){gathered++;last=crop;harvestBurst(i,crop);world.syncCrops();}
    if(n===beds.length-1&&last)toast(gathered>1?`Harvested ${gathered} crops from the garden.`:`${t(M.CROPS[last].name)} harvested.`,M.CROPS[last].icon);
  };if(n)setTimeout(run,n*140);else run();});
}
// A fruit tree takes 8 to 14 hours: hours and minutes read better than 28,799 seconds.
function growText(plot:M.Plot){const progress=M.cropProgress(plot),left=Math.ceil((1-progress)*M.cropDuration(plot)/1000);return progress>=1?(fitsBag(state,{[plot.crop!]:1})?'Ripe! Tap Harvest now to collect it.':'Ripe, but your backpack is full. Sell or store something, or expand the bag, then tap the bed to harvest.'):left>=3600?`About ${Math.floor(left/3600)} h ${Math.floor(left%3600/60)} min until ripe`:left>=60?`About ${Math.ceil(left/60)} min until ripe`:`About ${left} seconds until ripe`;}
/**
 * The garden's grow button (reference openSeeds/openPlot): place a kit already in the bag, else buy one with energy
 * (grey while it is out of reach), or a note at the cap. Only at home, never while visiting.
 */
function expandButton(growing:boolean){
  if(visiting||state.planet!=='home')return '';
  const kits=state.bag.plot_kit||0,cost=M.gardenExpansionCost(state);
  if(state.plots.length>=M.MAX_PLOTS)return `<p class="muted wide grow-button grow-max">🌱 Your garden has the maximum ${M.MAX_PLOTS} beds</p>`; // a note, not a button: nothing to press at the cap
  const label=growing?`➕ Expand garden: add 1 bed (${kits?'one in your bag':`ϟ ${cost}`})`:kits?`➕ Place another bed (${kits} in your bag)`:`➕ Expand garden: add 1 bed (ϟ ${cost})`;
  return `<button class="${kits||state.energy>=cost?'primary':'soft-button'} wide grow-button" data-action="expand">${label}</button>`;
}
/**
 * Reference buyPlot: pay for a garden bed kit if none is in the bag. The bed then goes down by itself on the free spot
 * nearest the garden, or, with "Place new beds myself" on, the see-through bed lets the player choose the spot.
 */
async function buyPlot(){
  // The same order as the rule (model.ts readyPlotKit), checked first so a grey button explains itself instead of asking the rules.
  if(state.plots.length>=M.MAX_PLOTS){toast(t('Your garden already has the maximum {count} beds.',{count:M.MAX_PLOTS}),'🌱');return;}
  if(state.planet!=='home'||visiting){toast('Garden beds belong at home. Return to your garden first.','🏡');return;}
  if(!(state.bag.plot_kit||0)&&state.energy<M.gardenExpansionCost(state)){toast(t('You need {amount} energy to expand the garden.',{amount:M.gardenExpansionCost(state)}),'ϟ');return;}
  const result=await perform('buyBedKit');if(!result)return;
  if(result==='bought')tone('buy');beginPlacement('plot_kit');
}
/** Puts a bed kit from the bag down automatically (expandGarden picks the spot); the kit stays in the bag if there is no room. */
async function autoPlaceBed(){
  if(!await perform('expandGarden')){toast('There is no free spot left for another bed. Your kit stays in your bag.','🌱');return;}
  const i=state.plots.length-1,p=M.bedPosition(state,i);closeDialog();world.syncCrops();plantBurst(i);tone('plant');
  world.fx?.burst({x:p.x,z:p.z},{n:10,color:['#9be36f','#ffe66d'],glow:true,speed:2.5,up:4,y:.3});
  toast('A new garden bed! Tap it to plant.','🌱');
}
/** The bed panel's upgrade row: level stars, the speed-up so far and the button for the next level (model.ts upgradeBed). */
function bedUpgradeRow(index:number){
  if(visiting||state.planet!=='home'||!state.plots[index])return '';
  const level=M.bedLevel(state.plots[index]),max=M.BED_MAX_LEVEL,cost=level<max?M.bedUpgradeCost(state,level):0,stars='★'.repeat(level)+'☆'.repeat(max-level);
  return `<div class="garden-actions bed-upgrade"><span><b class="bed-stars" aria-hidden="true">${stars}</b> ${esc(t('Bed level {level} of {max}',{level,max}))}${level?` · ${esc(t('−{percent}% grow time ({ratio}× harvests)',{percent:Math.round((1-1/M.bedSpeedUp(level))*100),ratio:M.bedSpeedUp(level)}))}`:''}</span>${level<max?`<button class="${state.energy>=cost?'primary':'soft-button'}" data-action="upgrade-bed" title="${esc(t('Each level halves this bed’s grow time: level 5 grows 32× faster.'))}">⬆ ${esc(t('Upgrade bed (ϟ {cost})',{cost}))}</button>`:`<span class="chip">${esc(t('Fully upgraded'))}</span>`}</div>`;
}
/** Redraws the open bed panel as the bed is now; a ripe bed is left alone (opening it harvests). */
function refreshPlot(){const p=state.plots[activePlot];if((modal==='plot'||modal==='plant')&&p&&!(p.crop&&M.cropProgress(p)>=1))plotDialog(activePlot);}
let plotSeen='',stockShown='';
/** A bed that ripens while its panel is open gets a Harvest button (the panel used to say "close this panel and tap the bed"). */
function ripeHarvestButton(p:M.Plot){if(!p.crop||M.cropProgress(p)<1||!fitsBag(state,{[p.crop]:1})||document.getElementById('harvest-bed'))return;document.querySelectorAll('#dialog-body .fertilizer-row,#dialog-body .garden-tip').forEach(e=>e.remove());$('#grow-time').closest('.bed-status')?.insertAdjacentHTML('afterend',localizeHtml(`<button class="primary harvest-ready" id="harvest-bed" data-action="harvest-bed">🧺 ${esc(t('Harvest now'))}</button>`));}
function stockKey(){let k='';for(const id in state.bag)k+=id+':'+state.bag[id]+',';k+='|';for(const id in state.chest)k+=id+':'+state.chest[id]+',';return k;}
function plotDialog(index:number) {
  if(visiting){network.visitCrop?.(index);return;}
  activePlot=index;const plot=state.plots[index];if(!plot)return;
  // A ripe bed harvests on tap; when the backpack has no room for it, the tap opens the bed's panel instead (with what to do), never nothing.
  const ripe=!!plot.crop&&M.cropProgress(plot)>=1,noRoom=ripe&&!fitsBag(state,{[plot.crop!]:1});
  if(ripe&&!noRoom){harvestNearby(index);return;}
  if(plot.crop){
    // Reference openPlot: the crop with a big progress bar, a card per fertilizer, a tip when there is none, then expand.
    const crop=M.CROPS[plot.crop],progress=M.cropProgress(plot),fertilizer=(['manure','spore'] as const).map(id=>{const n=state.bag[id]||0,item=M.ITEMS[id];
      return `<div class="crop-row garden-row fertilizer-row"><span class="crop-art">${art(id,item.icon)}</span><div><strong>${esc(t(item.name))} <span class="chip">×${n}</span></strong><p>${esc(item.desc)}</p></div><button class="primary" data-action="${id==='spore'?'fertilize':'fertilize-manure'}" ${n?'':'disabled'}>Use</button></div>`;}).join('');
    openDialog('plot','Growing bed',`<div class="crop-row garden-row bed-status"><span class="crop-art">${art(plot.crop,crop.icon)}</span><div><strong>${esc(t(crop.name))}</strong><div class="grow-meter big"><i id="grow-fill" style="width:${progress*100}%"></i></div><p class="muted" id="grow-time">${growText(plot)}</p></div></div>${noRoom?`<div class="button-row"><button class="primary" data-action="bag">🎒 ${esc(t('Open backpack'))}</button><button class="soft-button" data-action="open-market">🧺 ${esc(t('Sell produce'))}</button></div>`:''}${ripe?'':(M.isTreeCrop(plot.crop)?treeFertilizerNote():'')+fertilizer}<div class="garden-actions bed-move"><button class="soft-button" data-action="move-bed">✥ Move bed</button><span>The crop moves with its bed.</span></div>${!state.bag.manure&&!state.bag.spore?'<p class="garden-tip">💡 Defeat Grumpy Mushrooms, Bun Boars, Snapping Flowers… to collect fertilizer, or buy it at the equipment shop.</p>':''}${bedUpgradeRow(index)}${expandButton(true)}${helperRow(state,!!visiting,index)}`,'GARDEN BED '+(index+1),art(plot.crop,crop.icon));return;
  }
  const empty=state.plots.filter(p=>!p.crop).length;
  // Unlocked crops first, then locked ones by the level that opens them.
  const crops=Object.entries(M.CROPS).sort(([,a],[,b])=>Number(state.level<a.level)-Number(state.level<b.level)||a.level-b.level);
  // Reference openSeeds: the grow button first, "store this bed" on an extra bed, then the seeds. A ripe tap gathers the
  // ripe beds around it, so the old "Harvest all" button is gone from here.
  openDialog('plant','Choose a seed',`<div class="garden-actions"><button class="soft-button" data-action="move-bed">✥ Move bed</button>${M.isExtraBed(state,index)&&!M.bedLevel(state.plots[index])?'<button class="soft-button" data-action="store-bed">🎒 Store this bed</button>':''}<span>${state.plots.length} / ${M.MAX_PLOTS} beds · ${empty} empty</span></div><div class="crop-list">${crops.map(([id,c])=>{
    const level=M.cropLevel(state,id),locked=state.level<level,needsSeed=!!c.seed&&!state.bag[c.seed],item=M.ITEMS[id],effect=item?effectText(item):'';
    return `<div class="crop-row garden-row ${locked?'locked':''}"><span class="crop-art">${art(id,c.icon)}</span><div><strong>${esc(t(c.name))}</strong>${effect?`<p>${esc(effect)}</p>`:''}<div class="chips"><span class="chip chip-time">⏱ ${(ms=>ms>=3_600_000?`${+(ms/3_600_000).toFixed(1)} h`:`${ms/1000}s`)(tutorialPreview(state,id,M.bedGrowTime(state.plots[index],M.cropGrowTime(state,id))))}</span><span class="chip chip-xp">✨ ${M.cropXp(state,id)} XP</span>${item?`<span class="chip chip-energy">ϟ ${M.sellPrice(state,id)}</span>`:''}${c.seed?`<span class="chip chip-seed">${M.ITEMS[c.seed]?mini(c.seed):'🌰'} ${state.bag[c.seed]||0} seeds</span>`:''}</div></div>${locked?`<span class="chip chip-lock">🔒 Level ${level}</span>`:`<div class="button-row"><button class="primary" data-action="plant" data-item="${id}" ${needsSeed?'disabled':''}>Plant</button><button class="sky-button" data-action="plant-all" data-item="${id}" ${needsSeed||!empty?'disabled':''}>All (${c.seed?Math.min(empty,state.bag[c.seed]||0):empty})</button></div>`}</div>`;
  }).join('')}</div><div class="garden-secondary">${bedUpgradeRow(index)}${expandButton(false)}${helperRow(state,!!visiting,index)}</div>`,'YOUR GARDEN');
}
function inventory() {
  const entries=Object.entries(state.bag).filter(([id,n])=>n!>0&&(bagMode!=='wardrobe'||wardrobeItem(M.ITEMS[id]))) as [M.ItemId,number][];
  const slots:[M.GearSlot,string,string][]=[['weapon','⚔️','Weapon'],['side','🔫',sideOpen(state)?'Side gun':t('Side gun · level {level}',{level:SIDE_LEVEL})],['hat','👒','Hat'],['outfit','🧥','Outfit'],['boots','👟','Boots'],['pet','🐾','Pet'],['pet2','🐾','Second pet'],['disguise','🎭','Disguise']];
  if(selectedItem&&!state.bag[selectedItem])selectedItem=null;
  const item=selectedItem?M.ITEMS[selectedItem]:null,stats=M.activeStats(state),slot=item?.slot;
  // Two pet slots (pet-slots.ts): a pet counts as worn when every copy of it is in a slot; with both slots taken the player picks which pet stays home.
  const worn=!!selectedItem&&(slot==='pet'?M.wornCount(state.gear,selectedItem)>0&&M.looseQuantity(state,selectedItem)<1:!!slot&&state.gear[slot]===selectedItem),petSlot=slot==='pet'&&selectedItem?M.slotWearing(state.gear,selectedItem):null,petSwap=slot==='pet'&&!worn&&!M.freePetSlot(state.gear)&&M.gearLevel(selectedItem!)<=state.level;
  // The selected tile's green E (bag-tile.ts): the same first action the details card offers.
  // A gun beside a held blade or fists goes to the side slot (weapon-pair.ts), so E keeps both weapons.
  const toSide=!!selectedItem&&slot==='weapon'&&sideOpen(state)&&isGun(selectedItem)&&!(state.gear.weapon&&isGun(state.gear.weapon)),sideWorn=toSide&&state.gear.side===selectedItem;
  const primary:BagPrimary|null=!item?null:toSide?{action:'equip-side',label:sideWorn?'Equipped':'Side slot',disabled:sideWorn||M.gearLevel(selectedItem!)>state.level}:slot?(autoHeld(selectedItem!)||petSwap?null:{action:'equip',label:worn?'Equipped':'Equip',disabled:worn||M.gearLevel(selectedItem!)>state.level}):item.heal||item.buff?{action:'eat',label:'Use',disabled:false}:item.type==='decor'||item.type==='placeable'?{action:'place-decor',label:'Place',disabled:false}:null;
  if(!item)bagUi.card=false;
  openDialog('bag','Your explorer & backpack',`<div class="stat-strip"><span>❤️ <b>${Math.ceil(state.hp)}/${Math.round(stats.maxHp)}</b></span><span>⚔️ <b>${stats.attack.toFixed(1)}</b></span><span>🛡️ <b>${stats.defense}</b></span><span>💨 <b>${stats.speed.toFixed(1)}</b></span><span>✨ <b>${Math.round(stats.critChance*100)}% crit</b></span></div><div class="equipment">${slots.map(([key,icon,name])=>`<div><button data-action="inspect" data-item="${state.gear[key]||''}" ${!state.gear[key]?'disabled':''}><span>${state.gear[key]?art(state.gear[key]!,M.ITEMS[state.gear[key]!].icon):icon}</span><small>${state.gear[key]?esc(t(M.ITEMS[state.gear[key]!].name))+M.levelTag(state,state.gear[key]!):name}</small></button>${state.gear[key]&&!autoHeld(state.gear[key]!)?`<button class="unequip" data-action="unequip" data-slot="${key}" aria-label="Unequip ${name}">Remove</button>`:''}</div>`).join('')}</div><div class="section-label">${bagMode==='wardrobe'?'TO WEAR':'BACKPACK'} <span>${entries.reduce((n,[,q])=>n+q,0)} items${bagMode==='wardrobe'?'':' · '+slotMeterHtml(state,'bag',t)}</span></div>${IG.groupedHtml('bag',IG.groupItems(entries,([id])=>id,IG.BAG_ORDER,undefined,id=>M.ownedScore(state,id)),([id,count])=>`<div class="item-cell${id===selectedItem?' sel':''}"><button class="item-tile ${id===selectedItem?'selected':''}" data-action="inspect" data-item="${id}" aria-label="${esc(t(M.ITEMS[id].name))}, ${count}" aria-pressed="${id===selectedItem}"><span>${art(id,M.ITEMS[id].icon)}</span><b>${count}</b><small>${esc(t(M.ITEMS[id].name))}${M.levelTag(state,id)}</small>${Object.values(state.gear).includes(id)?'<i>Equipped</i>':''}</button>${id===selectedItem?bagCornerHtml(id,primary,t(M.ITEMS[id].name),t,esc):''}</div>`,'inventory-grid')||'<div class="empty-state"><span>🎒</span><strong>Your first harvest belongs here.</strong></div>'}${item?`<div class="item-detail item-card" id="bag-card" role="dialog" aria-label="${esc(t(item.name))}" ${bagUi.card?'':'hidden'}><button class="card-close" data-action="bag-card-close" aria-label="${esc(t('Close details'))}">×</button><span class="item-hero">${art(selectedItem!,item.icon)}</span><div><h3>${esc(t(item.name))}${M.levelTag(state,selectedItem!)}</h3>${M.powerChip(selectedItem!,state)}${slot&&slot!=='pet'&&state.gear[slot]&&state.gear[slot]!==selectedItem?`<p class="card-compare">${esc(t('Wearing now'))}: <b>${esc(t(M.ITEMS[state.gear[slot]!].name))}</b> ${M.powerChip(state.gear[slot]!,state)}</p>`:''}${M.gearProgressHtml(state,selectedItem!)}<p>${esc(item.desc)}</p>${M.petCardHtml(selectedItem!,state)}${slot==='disguise'?`<div data-dz="${selectedItem}"></div>`:''}<div class="button-row">${sideButtonHtml(state,selectedItem!,t)}${slot&&autoHeld(selectedItem!)?'<span class="chip">Used automatically near ponds</span>':petSwap?M.PET_SLOTS.map(key=>`<button class="primary" data-action="equip" data-item="${selectedItem}" data-slot="${key}">${esc(t('Replace {name}',{name:t(M.ITEMS[state.gear[key]!].name)}))}</button>`).join(''):slot?`<button class="primary" data-action="equip" data-item="${selectedItem}" ${worn||M.gearLevel(selectedItem!)>state.level?'disabled':''}>${worn?'Equipped':'Equip'}</button>${petSlot?`<button class="soft-button" data-action="unequip" data-slot="${petSlot}">${esc(t('Leave at home'))}</button>`:''}${M.gearLevel(selectedItem!)>state.level?`<span class="chip chip-gate">🔒 ${esc(t('Needs level {level}',{level:M.gearLevel(selectedItem!)}))}</span>`:''}`:''}${slot&&!worn&&!M.isPenned(selectedItem!)?tryOnButton(selectedItem!):''}${item.heal||item.buff?`<button class="primary" data-action="eat" data-item="${selectedItem}">Use${item.heal?` · +${item.heal} HP`:''}</button>`:''}${item.weapon&&item.weapon.kind!=='rod'?`<button class="soft-button" data-action="forge-menu" data-item="${selectedItem}">🔨 Forge +${M.forgeLevel(state,selectedItem!)}</button>`:''}${M.looseQuantity(state,selectedItem!)>0&&!M.isPenned(selectedItem!)?`<button class="soft-button" data-action="drop-item" data-item="${selectedItem}">Drop one</button>`:''}${item.type==='decor'||item.type==='placeable'?`<button class="primary" data-action="place-decor" data-item="${selectedItem}">Place</button>`:''}</div></div></div>`:''}${bagMode==='wardrobe'?'':expandCardHtml(state,'bag',t,mini)}${bagMode==='wardrobe'?'':'<div class="button-row"><button class="soft-button" data-action="go" data-kind="cook">🔥 Kitchen</button><button class="soft-button" data-action="decorations">🏡 Decorate</button><button class="soft-button" data-action="journal-tab" data-kind="collection">🐟 Fish log</button></div>'}`,'CHARACTER');
  if(bagUi.card)placeBagCard($('#dialog-body'));
}
// "36 energy · 6 XP · 15 stars" becomes three coloured chips.
function rewardChips(label:string){return label.split(' · ').filter(Boolean).map(part=>{const kind=/energy|năng lượng/i.test(part)?'energy':/xp/i.test(part)?'xp':/star|sao/i.test(part)?'star':'';return `<span class="chip${kind?` chip-${kind}`:''}">${kind==='energy'?'ϟ ':kind==='xp'?'✨ ':kind==='star'?'⭐ ':''}${esc(kind?part.replace(/\s*(energy|stars?|năng lượng|sao)$/i,''):part)}</span>`;}).join('');}
// Materials as small chips: icon and have/need like the reference (the name is a tooltip and screen-reader text); red = still short.
// "Have" is what the station can use: the loose bag, plus the house chest at home (pantry.ts), which the tooltip names.
function materialChips(materials?:M.Inventory){const list=Object.entries(materials??{}) as [M.ItemId,number][];return list.length?`<span class="chips">${list.map(([id,n])=>{const have=M.pantry(state,id),chest=M.fromChest(state,id,n),name=esc(t(M.ITEMS[id].name))+(chest?' · '+esc(t('{count} from the chest',{count:chest})):'');return `<span class="chip${have<n?' chip-miss':''}" title="${name}">${mini(id)}<span class="vh">${name}</span> ${have}/${n}</span>`;}).join('')}</span>`:'';}
const JOURNAL_TABS:[ProgressKind,string][]=[['story','Story'],['daily','Daily'],['weekly','Weekly'],['achievements','Achievements'],['pass','Star pass'],['bounties','Bounties'],['collection','Collection'],['challenges','Challenges']];
function quests(){
  const entries=progressEntries(state,journalTab),claimable=entries.filter(e=>e.complete&&!e.claimed).length;
  openDialog('quests','Your adventure journal',`${journalTabsHtml(journalBadges(state),journalTab,JOURNAL_TABS)}<button class="sky-button almanac-open" data-action="insight">📒 The Village Almanac</button><p class="intro">${journalTab==='daily'?'New tasks every day.':journalTab==='weekly'?'Resets each week.':journalTab==='pass'?'Daily and weekly stars unlock rewards.':journalTab==='bounties'?'Hunt creatures across the worlds.':journalTab==='collection'?'Fish found and your best catches.':'Every little win counts.'} ${claimable?`<b>${claimable} ready!</b>`:''} ${journalTab==='daily'?esc(t('Rerolls left today: {n}',{n:Math.max(0,3-dailyRerollsUsed(state.progression.daily))})):''}</p>${journalTab==='challenges'?`<div class="button-row">${['kill','skill','harvest','fish','boss'].map(type=>`<button class="soft-button" data-action="start-challenge" data-kind="${type}" ${state.level<2||entries.some(e=>!e.claimed)?'disabled':''}>${challengeTitle(type)}</button>`).join('')}</div>`:''}<div class="quest-list">${entries.map(e=>`<div class="quest-row ${e.claimed?'complete':e.complete?'current':''}"><span>${e.claimed?'✓':e.icon??'⭐'}</span><div><strong>${esc(e.title)}<b>${Math.min(e.progress,e.target)}/${e.target}</b></strong><small>${esc(e.description)}</small><div class="entry-meter"><i style="width:${Math.min(100,e.progress/e.target*100)}%"></i></div></div><div class="quest-reward"><span class="chips">${rewardChips(e.rewardLabel)}</span><button class="primary" data-action="progress-claim" data-kind="${journalTab}" data-id="${esc(e.id)}" ${!e.complete||e.claimed?'disabled':''}>${e.claimed?'Collected':'Collect'}</button>${journalTab==='daily'&&!e.claimed&&!e.id.endsWith('login')&&!e.id.endsWith('chest')?`<button class="text-button" data-action="reroll-daily" data-index="${Number(e.id.split(':').at(-1))}" ${dailyRerollsUsed(state.progression.daily)>=3?'disabled':''}>Reroll</button>`:''}</div></div>`).join('')||'<p class="empty-state">More discoveries are waiting out in the world.</p>'}</div>`,'EXPLORE • GROW • COLLECT');
  // The collection tab also shows every fish: caught ones in colour with the record size, the rest as silhouettes.
  if(journalTab==='collection'){
    const fishIds=Object.keys(M.FISH).filter(id=>M.FISH[id].rarity!=='junk'),caught=fishIds.filter(id=>state.fishRecords[id]);
    $('#dialog-body').insertAdjacentHTML('beforeend',localizeHtml(`<div class="section-label">FISH <span>${caught.length} / ${fishIds.length} caught</span></div><div class="fish-grid">${fishIds.map(id=>{const f=M.FISH[id],record=state.fishRecords[id];return `<div class="fish-card ${record?'':'unknown'} ${f.rarity}"><span>${art(id,f.icon)}</span><strong>${record?esc(f.name):'???'}</strong><small>${record?formatSize(record):f.rarity}</small></div>`;}).join('')}</div>`));
  }
  // The story tab shows the whole chapter: finished steps, the current one, then what comes next.
  if(journalTab==='story'){
    const index=state.progression.story.index,chapter=storyStep(index).chapter,steps=STORY_STEPS.map((_,i)=>({...storyStep(i,state),i})).filter(step=>step.chapter===chapter&&index<STORY_STEPS.length);
    const list=$('#dialog-body .quest-list'),deeds=world.story?.page('journal');if(list&&deeds)list.insertAdjacentHTML('beforebegin',deeds);if(!list||!steps.length)return;
    const done=steps.filter(step=>step.i<index).map(step=>`<div class="quest-row complete"><span>✓</span><div><strong>${esc(step.title)}</strong><small>Step ${step.i+1} · complete</small></div></div>`).join('');
    const next=steps.filter(step=>step.i>index).map(step=>`<div class="quest-row locked"><span>🔒</span><div><strong>${esc(step.title)}</strong><small>Finish the step before to unlock</small></div></div>`).join('');
    list.insertAdjacentHTML('afterbegin',localizeHtml(`<div class="chapter-banner">${esc(storyStep(index).icon??'📖')} Chapter ${chapter+1} <b>${steps.filter(step=>step.i<index).length} / ${steps.length}</b></div>${done}`));
    list.insertAdjacentHTML('beforeend',localizeHtml(next));foldLists('quests',$('#dialog-body'));
  }
}
const SHOP_TABS=['Weapons','Clothing','Pets','Disguises','Supplies','Decor','Dyes'];
/** "Try on" for wearable gear not already worn; pressed while the explorer is wearing it as a preview. */
function tryOnButton(id:M.ItemId){return canTryOn(id)&&!Object.values(state.gear).includes(id)?`<button class="soft-button try-on" data-action="try-on" data-item="${id}" aria-pressed="${tryingOn===id}">${tryingOn===id?'👀 Trying on':'👕 Try on'}</button>`:'';}
function shop(){
  // Special offers (special-offers.ts): a tag by the name and a line on how the item is usually obtained.
  const specialTag=(id:string)=>M.isSpecial(id)?` <span class="special-tag">${esc(t('✨ Special'))}</span>`:'',gated=(id:string)=>M.gearLevel(id)>state.level,gate=(id:string)=>gated(id)?`<span class="chips"><span class="chip chip-gate">🔒 ${esc(t('Needs level {level}',{level:M.gearLevel(id)}))}</span></span>`:'',specialNote=(id:string)=>M.isSpecial(id)?`<p class="special-note">${esc(t(M.SOURCE_NOTE[M.specialSource(id)]))}</p>`:'';
  const matches=(item:M.ItemDef)=>shopTabMatches(shopTab,item),buyState=(id:string,item:M.ItemDef)=>priceButtonState(gated(id),state.energy<M.shopPrice(state,id)!||!M.hasMaterials(state,item.materials));
  // Weakest to strongest (item-power.ts), ties by price; special offers (one flat price) tie by their usual worth.
  const entries=IG.groupItems(Object.entries(M.ITEMS).filter(([id,item])=>M.shopPrice(state,id)!==null&&matches(item)),([id])=>id,IG.GEAR_ORDER,([id])=>M.isSpecial(id)?M.ITEMS[id].sell:M.shopPrice(state,id)??0);
  openDialog('shop','Little outfitters',`<nav class="panel-tabs" aria-label="Shop categories">${SHOP_TABS.map(tab=>`<button class="${shopTab===tab?'active':''}" aria-pressed="${shopTab===tab}" data-action="shop-tab" data-kind="${tab}">${tab}</button>`).join('')}</nav>${IG.groupedHtml('shop',entries,([id,item])=>`<div class="shop-item${M.isSpecial(id)?' special-offer':''}"><span class="shop-icon">${art(id,item.icon)}</span><div><strong>${esc(t(item.name))}${specialTag(id)}${state.bag[id]?M.levelTag(state,id):''}${state.bag[id]?` <small>×${state.bag[id]}</small>`:''}${needsDuplicateConfirm(state,id)?` <span class="owned-tag">${esc(t('Owned'))}</span>`:''}</strong>${M.powerChip(id)}<p>${esc(item.desc)}</p>${M.petCardHtml(id,state,true)}${item.slot==='disguise'?`<div data-dz="${id}"></div>`:''}${specialNote(id)}${gate(id)}${materialChips(item.materials)}</div>${Tester.isTester(state)&&M.isSpecial(id)?'<div class="button-row tester-row">':''}<button class="primary${buyState(id,item).short?' looks-disabled':''}" data-action="buy" data-item="${id}" ${buyState(id,item).disabled?'disabled':''} ${buyState(id,item).short?'aria-disabled="true"':''}>ϟ ${M.shopPrice(state,id)!.toLocaleString()}</button>${Tester.isTester(state)&&M.isSpecial(id)?Tester.testerBuyButton(state,id)+'</div>':''}${sideButtonHtml(state,id,t)}${item.weapon?.kind==='rod'&&state.bag[id]?'<span class="chip">Used automatically near ponds</span>':item.slot?Object.values(state.gear).includes(id)?'<span class="chip chip-seed">✓ Equipped</span>':state.bag[id]?`<button class="sky-button" data-action="equip" data-item="${id}" ${gated(id)?'disabled':''}>Equip</button>`:'':''}${tryOnButton(id)}</div>`)||'<p class="empty-state">Visit the workshop for this collection.</p>'}`,energyKicker(state.energy));
  if(shopTab==='Pets'&&state.planet==='home'&&!visiting)$('#dialog-body').insertAdjacentHTML('beforeend',localizeHtml('<div class="button-row"><button class="soft-button" data-action="pen-menu">🐔 Animal pen</button></div>'));
  if(shopTab==='Dyes')dyes.fill(); // the Dyes tab body (dye-ui.ts)
}

// The market, like the reference's (bundle @939401): one big button sells every crop, fish and junk stack; rows sell 1 or all.
function market(){const sellable=(Object.keys(state.bag) as M.ItemId[]).map(id=>[id,M.looseQuantity(state,id)] as [M.ItemId,number]).filter(([id,n])=>M.ITEMS[id].sell>0&&n>0),produce=produceLots(state);openDialog('sell','From your garden, with love',`<div class="owl-note"><span>🧺</span><p><strong>Harvest market</strong>Trade treasures for energy. Keep a snack for the trail!</p></div>${produce.total?`<button class="primary sell-produce" data-action="sell-produce">Sell all produce &amp; fish → ϟ ${produce.total}${produce.fromChest?`<small class="from-chest">${esc(t('{count} from the chest',{count:produce.fromChest}))}</small>`:''}</button>${cookSellHtml(cookSellPlan(state),esc)}`:''}${IG.groupedHtml('sell',IG.groupItems(sellable,([id])=>id,IG.BAG_ORDER),([id,n])=>`<div class="shop-item"><span class="shop-icon">${art(id,M.ITEMS[id].icon)}</span><div><strong>${esc(t(M.ITEMS[id].name))} <small>×${n}</small></strong><div class="chips"><span class="chip chip-energy">ϟ ${M.sellPrice(state,id)} each</span></div></div><div class="button-row"><button class="soft-button" data-action="sell-one" data-item="${id}">Sell 1</button>${n>1?`<button class="primary" data-action="sell-all" data-item="${id}" aria-label="Sell all for ${n*M.sellPrice(state,id)} energy">All · ϟ ${n*M.sellPrice(state,id)}</button>`:''}</div></div>`)||'<div class="empty-state"><span>🌾</span><strong>Something good is growing</strong><p>Bring crops, fish, or materials to sell here.</p><button class="primary" data-action="go" data-kind="plot">Visit the garden →</button></div>'}`,energyKicker(state.energy));}
// The chest as two grids of big item tiles, like the reference: tap a tile to move that stack across.
function storage(){const tiles=(inv:M.Inventory,toChest:boolean)=>IG.groupedHtml(toChest?'chest-bag':'chest',IG.groupItems((Object.entries(inv)as[M.ItemId,number][]).filter(([,n])=>n>0),([id])=>id,IG.BAG_ORDER),([id,n])=>{const name=esc(t(M.ITEMS[id].name)),locked=toChest&&M.looseQuantity(state,id)===0;return `<button class="chest-slot" data-action="transfer" data-item="${id}" data-direction="${toChest?'store':'take'}" ${locked?'disabled':''} title="${name}" aria-label="${toChest?'Store':'Take'} ${name}, ${n}${locked?' (equipped)':''}"><span>${art(id,M.ITEMS[id].icon)}</span>${n>1?`<b>${n}</b>`:''}</button>`;},'chest-grid');openDialog('chest','Keep your treasures safe',`<p class="intro">Tap an item to move it between your backpack and the chest. Chest items stay safe if you get knocked out.</p><div class="storage-columns"><div><h3>🎒 Backpack ${slotMeterHtml(state,'bag',t)}</h3>${tiles(state.bag,true)?tiles(state.bag,true):'<p class="muted">Nothing here yet.</p>'}</div><div><h3>📦 Chest ${slotMeterHtml(state,'chest',t)}</h3>${tiles(state.chest,false)?`<button class="soft-button take-all" data-action="take-all">Take all</button>${tiles(state.chest,false)}`:'<p class="muted">Room for something special.</p>'}</div></div>${expandCardHtml(state,'chest',t,mini)}`,'YOUR STORAGE CHEST');}
// The wishing crystal, like the reference's openUpgrade: energy on top, one compact card per stat with level, current value and gain.
/** The crystal answers a wish: a ring and sparks at the crystal and "<icon> <name> ↑" over the explorer, as in the reference. */
function upgradeFeedback(kind:keyof typeof M.UPGRADES){const crystal=world.entities.find(e=>e.kind==='upgrade'),def=M.UPGRADES[kind];if(crystal){world.fx?.ring({x:crystal.x,z:crystal.z},{color:'#8ef6ff',to:3,life:.6});world.fx?.burst({x:crystal.x,z:crystal.z},{n:20,color:['#8ef6ff','#d68cff','#ffffff'],glow:true,speed:4,up:8,y:1.6});}floating(`${def.icon} ${t(def.name)} ↑`,world.position.x,world.position.z,'lvl');}
/** The on-screen movement pad shows only when chosen in Settings (the reference is tap-to-move only). */
const mobileJoystickDefault=matchMedia('(pointer: coarse)').matches;
function joystickEnabled(){return state.settings.movePad??mobileJoystickDefault;}
function applyMovePad(){$('#hud').classList.remove('move-pad');joystick.setEnabled(joystickEnabled());controls.apply();movement.clear();measureHud();}
function upgrades(){openDialog('upgrade','A wish for something more',`<div class="en-head">Energy: <b>ϟ ${state.energy.toLocaleString()}</b></div><div class="upgrade-cards">${upgradeCards(state).map(c=>`<div class="upgrade-card"><span class="upgrade-icon">${c.icon}</span><div><strong>${t(c.name)} <small>Level ${c.level}</small></strong><p>Now: ${c.now} • ${c.gain}</p></div><button class="primary" data-action="upgrade" data-kind="${c.kind}" ${c.affordable?'':'disabled'}>${c.max?'MAX':`ϟ ${c.cost}`}</button></div>`).join('')}</div>`,'THE WISHING CRYSTAL');}
/** The Ember Well: lower its stone lid to keep the Cinderpeak Colossus asleep (solo play), lift it to let the daily event come (colossus-sleep.ts). */
function wellDialog(){
  // `lid`: the player's own lid, or 'auto' for the level rule (the default: asleep below 20, soothed from 20 on; colossus-sleep.ts).
  const online=!!actionHandler||!!persistence,choice=colossusChoice(),lid=choice??'auto',level=state.level;
  const rule=!choice?`<p class="well-rule">🌙 ${esc(t(level<COLOSSUS_LEVEL?'Sleeping until level {need} (you are level {level}).':'Automatic: it comes soothed now that you are level {level}.',{need:COLOSSUS_LEVEL,level}))}</p>`:'';
  const story=(online?'':world.story?.page('hand')??'')+`<h3>${esc(t('Cinderpeak Colossus'))}</h3><p class="intro">${esc(t('The hand belongs to the giant asleep under the hills. The coal stays warm because he is breathing under the stones.'))}</p>`;
  const pick=(action:string,icon:string,label:string,hint:string,on:boolean)=>`<button class="${on?'primary':'soft-button'} well-choice" data-action="${action}" aria-pressed="${on}">${icon} <span>${esc(t(label))}</span><small>${esc(t(hint))}</small></button>`;
  const body=online?`<p>${esc(t('In a shared world the Colossus belongs to everyone, so the lid will not budge. It wakes on the server’s clock.'))}</p>`
    :`<p>${esc(t(lid==='soothed'?'The spring glows soft blue. The Colossus will still come, but gentle as a sleepy pup: with 200,000 health and blows fifty times lighter, under a normal sky.':lid==='asleep'?'The stone lid is down. The sky stays bright and the Colossus sleeps through its hour.':lid==='wild'?'The lid hangs open on its chain. The Colossus wakes at full strength and the canyon darkens.':'A heavy stone lid hangs on a chain beside the hand, and a cool spring runs beneath it. Choose how the Colossus should wake.'))}</p>${rule}<div class="button-row well-choices">${pick('well-auto','🌙','Automatic',t('Asleep below level {need}, soothed from level {need} on.',{need:COLOSSUS_LEVEL}),!choice)}${pick('well-wild','🌋','Let it wake','The canyon darkens and the giant fights at full strength.',choice==='wild')}${pick('well-soothe','💧','Soothe it','It comes with 200,000 health and 50 times lighter blows, and the sky stays bright.',choice==='soothed')}${pick('well-sleep','🪨','Lower the lid','It sleeps through its hour. No fight.',choice==='asleep')}</div>`;
  openDialog('well','The stone hand',story+body,'KEEPER OF THE EMBER','🔥');if(!online)void import('./colossus-well-ui.ts').then(m=>modal==='well'&&m.mountWell($('#dialog-body'),{t,esc,fits:fitsBag,add:M.addItem,state:()=>state,change,toast,slot:activeKey(),lid:colossusLid(level)}),()=>{}); // what each choice pays, and the sleeping well's gift
}
function cooking(){if(!M.kitchenOpen(state)&&!Tester.isTester(state)){openDialog('cook','A warm meal for the trail',`<p class="intro">🔒 ${esc(t('Unlocks at level {level}',{level:M.KITCHEN_LEVEL}))}</p>`,'VOLCANO KITCHEN');return;}const ingredients=M.pantryIds(state).filter(id=>M.ITEMS['cooked_'+id]).map(id=>[id,M.pantry(state,id)] as const);const cookTotal=ingredients.reduce((a,[,n])=>a+n,0);openDialog('cook','A warm meal for the trail',`<p class="intro">Cooked food heals more and lasts longer. Cooking here is free.</p>${cookTotal?`<button class="primary sell-produce cook-everything" data-action="cook-everything">${esc(t('Cook all → {count} meals',{count:cookTotal}))}</button>`:''}<div class="shop-grid">${ingredients.map(([id,n])=>`<div class="shop-item"><span class="shop-icon">${art(id,M.ITEMS[id].icon)}</span><div><strong>${esc(t(M.ITEMS[id].name))} <small>×${n}</small></strong><p>${esc(M.ITEMS['cooked_'+id].desc)}</p><span class="chips"><span class="chip cook-result">→ ${mini('cooked_'+id)} ${esc(t(M.ITEMS['cooked_'+id].name))}</span></span></div><div class="button-row"><button class="soft-button" data-action="cook-one" data-item="${id}">Cook 1</button><button class="primary" data-action="cook-all" data-item="${id}" aria-label="Cook all">All</button></div></div>`).join('')||'<p class="empty-state">Bring crops, fish, or meat from your adventures.</p>'}</div>${dishesHtml(state,farmUi)}${Tester.testerKitchenHtml(state,art)}`,'VOLCANO KITCHEN');}
/**
 * The animal pen collects all ready stock, nearest first and 140 ms apart; tapping an animal collects only its stock.
 * With nothing waiting, either interaction opens the pen panel.
 */
const farmUi:FarmUi={art,esc,mini,chips:materialChips,effect:effectText};let penShown='';
function penDialog(){if(visiting)return;world.wantFarm();penShown=penSignature(state);const built=M.penBuilt(state);openDialog('pen',built?'Your animal pen':'A spot for an animal pen',penHtml(state,farmUi),built?'ANIMAL PEN':'PEN SITE',built?'🐔':'🪧');}
/** Asks before feeding a crop that sells for more than the time it saves (farm.ts feedLoses); "Feed anyway" re-sends the button. */
function feedConfirm(crop:string,action:string,id?:string){const item=M.ITEMS[crop];openDialog('feed-confirm','Feed this crop?',`<p class="intro">${esc(t('{crop} sells for ϟ {sell} at the market, more than feeding it saves. Feed it anyway?',{crop:t(item.name),sell:M.sellPrice(state,crop)}))}</p><div class="button-row"><button class="soft-button" data-action="pen-menu">${esc(t('Keep it'))}</button><button class="primary" data-action="${action}" ${id?`data-id="${esc(id)}"`:''} data-sure="1">${esc(t('Feed anyway'))}</button></div>`,'ANIMAL PEN',item.icon);}
/** Buys the pen: the yard and coop pop up on the plot with a burst, then the panel offers animals. */
async function buildPenAction(){
  const check=M.canBuildPen(state);
  if(check==='energy'){toast(`You need ${M.PEN_BUILD.price} energy to build the pen.`,'ϟ');return;}
  if(!await perform('buildPen'))return;
  world.showPenBuilt();tone('success');world.fx?.burst({x:M.PEN.x,z:M.PEN.z},{n:22,color:['#ffe66d','#f2cf5b','#ffffff','#ff9ec4'],glow:true,speed:3.2,up:5,y:.5});
  // Close the panel so the yard is seen popping up, then offer the animals.
  closeDialog();toast('The animal pen is built! Buy a chick to get started.','🐔');setTimeout(()=>{if(!modal)penDialog();},1100);
}
function penTap(){if(M.readyAnimals(state).length)collectFarm();else penDialog();}
function feedBurst(uid:number,source:GainSource='own'){if(!gainShows(source))return;const p=world.farmView?.positionOf(uid);if(p)world.fx?.burst({x:p.x,z:p.z},{n:6,color:['#9be36f','#ffe66d'],size:.08,speed:1.5,up:3,y:.4});}
function farmCollectFeedback(collected:readonly M.Collected[],origin?:{x:number;z:number},source:GainSource='own',by?:{x:number;z:number}){
  if(!gainShows(source))return; // the products are already in the bag or chest: only the flight, orbs and floats are skipped
  const groups=new Map<number,M.Collected[]>();for(const product of collected){const list=groups.get(product.uid)??[];list.push(product);groups.set(product.uid,list);world.farmView?.collect(product.uid,product.item,origin??world.farmView?.positionOf(product.uid)??M.PEN);}
  for(const [uid,list]of groups){const p=world.farmView?.positionOf(uid)??origin??M.PEN;world.fx?.burst({x:p.x,z:p.z},{n:8,color:['#fff7c2','#ffe66d','#ffffff'],glow:true,speed:3,up:5,y:.6});world.fx?.orbs({x:p.x,z:p.z},2,'#ffe66d',orbTarget(source==='worker'?by:undefined));gainStat('xp',M.ANIMALS[list[0].kind].xp*list.length);}
  if(collected.length)tone('harvest');
}
function collectFarm(uid?:number){
  if(visiting||world.planet!=='home')return;
  const collectingState=state;
  const me=world.position,order=M.readyAnimals(state).filter(a=>uid===undefined||a.uid===uid).map(a=>({a,p:world.farmView?.positionOf(a.uid)??{x:M.PEN.x,z:M.PEN.z}})).sort((x,y)=>Math.hypot(x.p.x-me.x,x.p.z-me.z)-Math.hypot(y.p.x-me.x,y.p.z-me.z));
  const got:M.Collected[]=[];if(modal==='pen')closeDialog();
  order.forEach(({a,p:origin},n)=>{const run=async()=>{
    if(state!==collectingState||visiting||world.planet!=='home')return;
    const collected=await perform<M.Collected[]>('collectProducts',{uids:[a.uid]});if(state!==collectingState||visiting||world.planet!=='home')return;const c=collected?.[0];
    if(c){got.push(...collected!);farmCollectFeedback(collected!,origin);}
    if(n===order.length-1&&got.length)toast(collectText(got),M.ITEMS[got[0].item].icon);
  };if(n)setTimeout(run,n*140);else run();});
}
/** A worn pet's shot for the combat simulation (pet-slots.ts: index 0 = the first companion, 1 = the second; the dog tosses through `dog`). */
const petFighters:{key:string;fighter:PetFighter|null}[]=[{key:'',fighter:null},{key:'',fighter:null}];
function petShooter(index:0|1){
  const id=M.companionId(state.gear,index),pet=id?M.ITEMS[id]?.pet:undefined,pen=index?world.petPen2:world.petPen,at=(index?world.companion2:world.companion).position;
  if(!id||!pet||!started||visiting||fishGame||!pen?.mayFight(world.planet,world.position,!!world.interior))return null;
  // One object a slot, rebuilt only when the pet or its level changes: the simulation asks every frame while a pet is out.
  const factor=M.gearFactor(state,id),key=id+':'+factor,cache=petFighters[index];if(cache.key!==key){cache.key=key;const f=petFighter(id,factor,pet.shot);cache.fighter=f?{...f,x:0,z:0}:null;}
  if(cache.fighter){cache.fighter.x=at.x;cache.fighter.z=at.z;}return cache.fighter;
}
/**
 * The old Settings switch 'Guard dog follows me' (this device, 'zoo-dog-stays') is gone: who comes along is chosen in the
 * bag. A player who had switched it off keeps a dog that stays home: the dog pet is taken off once, then the key is removed.
 */
async function migrateDogStays(){
  let stays=false;try{stays=localStorage.getItem('zoo-dog-stays')==='1';if(!stays)localStorage.removeItem('zoo-dog-stays');}catch{return;}
  if(!stays||!M.ownsDog(state))return; // no dog in this save yet: the choice waits for the one that has it
  const slot=M.slotWearing(state.gear,M.DOG_PET);if(slot&&!await perform('unequip',{slot},{quiet:true}))return; // refused (offline hiccup): try again next time
  try{localStorage.removeItem('zoo-dog-stays');}catch{/* asked again next time: harmless */}
  if(slot){world.refreshPlayer();save();}
}
async function buyAnimal(kind:M.AnimalKind){
  const check=M.canBuyAnimal(state,kind),d=M.ANIMALS[kind];
  if(check==='energy'){toast(`You need ${M.priceOf(state,kind)} energy for a ${d.baby.toLowerCase()}.`,'ϟ');return;}
  const a=await perform('buyAnimal',{kind});if(!a)return;
  tone('coin');toast(`A little ${d.baby.toLowerCase()} joined your pen!`,d.babyIcon);penDialog();
  if(kind==='dog'){world.refreshPlayer();toast(t(M.dogWorn(state.gear)?'Your guard dog comes along as a pet. Leave it at home from your backpack.':'Your guard dog waits at its pen. Bring it along from your backpack.'),'🐕');}
  setTimeout(()=>{const p=world.farmView?.positionOf(a.uid);if(p)world.fx?.burst({x:p.x,z:p.z},{n:12,color:['#ffd6e8','#ffe66d','#ffffff'],glow:true,speed:2.5,up:4,y:.3});},50);
}
function crafting(){
  const recipes=M.RECIPES.map((recipe,index)=>({...recipe,index})).filter(r=>r.station===craftStation),categories=['All',...new Set(recipes.map(r=>r.category))];
  if(!categories.includes(craftTab))craftTab='All';
  openDialog('craft',craftStation==='forge'?'The ember forge':'Made with a little magic',`<div class="button-row"><button class="soft-button" data-action="forge-menu">🔨 Strengthen weapons</button>${Tester.isTester(state)?Tester.TESTER_TAG:''}</div><nav class="panel-tabs" aria-label="Workshop categories">${categories.map(category=>`<button class="${craftTab===category?'active':''}" data-action="craft-tab" data-kind="${esc(category)}">${esc(category)}</button>`).join('')}</nav>${IG.groupedHtml('craft',IG.groupItems(recipes.filter(r=>craftTab==='All'||r.category===craftTab),r=>r.result,IG.GEAR_ORDER,r=>r.energy),r=>`<div class="shop-item"><span class="shop-icon">${art(r.result,M.ITEMS[r.result].icon)}</span><div><strong>${esc(t(M.ITEMS[r.result].name))}${r.count&&r.count>1?` ×${r.count}`:''}</strong>${M.powerChip(r.result)}<p>${esc(M.ITEMS[r.result].desc)}</p>${materialChips(r.materials)}</div>${Tester.isTester(state)?'<div class="button-row tester-row">':''}<button class="primary" data-action="craft" data-index="${r.index}" aria-label="Craft for ${r.energy} energy" ${!M.canCraft(state,r.index)?'disabled':''}><span class="wide-label">Craft </span>ϟ ${r.energy}</button>${Tester.testerMakeButton(state,'tester-craft',r.index,r.energy)}${Tester.isTester(state)?'</div>':''}</div>`)||'<p class="empty-state">Collect materials on your travels, then return.</p>'}`,craftStation==='forge'?'LAVA FURNACE':'WORKSHOP');
}
function forgeMenu(id?:string){
  const weapons=Object.entries(state.bag).filter(([key,n])=>n!>0&&M.ITEMS[key]?.slot==='weapon'&&M.ITEMS[key]?.weapon?.kind!=='rod');
  if(id)selectedItem=id;
  openDialog('forge','Strengthen your weapon',`<div class="button-row"><button class="soft-button" data-action="craft-back">← ${esc(t(craftStation==='forge'?'Back to the furnace':'Back to the workshop'))}</button></div><p class="intro">Each attempt has a 50% chance to add one forge level up to +5, then 30%, up to +15 (about 2 tries per level at first, then about 3.3). Each level adds 1% attack. Failed attempts consume materials and energy, but never lower your weapon level.</p><div class="shop-grid">${weapons.map(([key])=>{const level=M.forgeLevel(state,key),cost=M.forgeCost(level);return `<div class="shop-item"><span class="shop-icon">${art(key,M.ITEMS[key].icon)}</span><div><strong>${esc(t(M.ITEMS[key].name))} +${level}</strong><p>${t('Attack bonus: {count}%',{count:level})}</p>${level<15?`<p class="muted">${esc(t('Chance {chance}% · about ϟ {energy} per level on average',{chance:Math.round(M.forgeChance(level)*100),energy:M.forgeExpected(level).energy.toLocaleString()}))}</p>`+materialChips(cost.materials):'<p>Maximum forge level</p>'}</div>${Tester.isTester(state)?'<div class="button-row tester-row">':''}<button class="primary" data-action="forge" data-item="${key}" ${M.canForge(state,key)?'':'disabled'}>${level<15?'ϟ '+cost.energy:t('Maximum')}</button>${level<15?Tester.testerMakeButton(state,'tester-forge',key):''}${Tester.isTester(state)?'</div>':''}</div>`;}).join('')||'<p class="empty-state">Get a weapon first, then bring it here to forge.</p>'}</div>`,'WEAPON FORGE','🔨');
}
function decorations(){
  const owned=Object.entries(state.bag).filter(([id,n])=>n!>0&&(M.ITEMS[id].type==='decor'));
  openDialog('decor','Make this place your own',`<p class="intro">Pick an item, tap the ground to move it, ↻ turns it, then ✔ Place.</p><div class="shop-grid">${owned.map(([id,n])=>`<div class="shop-item"><span class="shop-icon">${art(id,M.ITEMS[id].icon)}</span><div><strong>${esc(t(M.ITEMS[id].name))} ×${n}</strong></div><button class="primary" data-action="place-decor" data-item="${id}">Place</button></div>`).join('')||'<p class="muted">No decorations yet. Find them in the shop’s Decor tab.</p>'}</div><div class="section-label">PLACED AT HOME</div><div class="shop-grid">${state.decorations.map(d=>`<div class="storage-row decor-row"><span>${mini(d.id)} ${esc(t(M.ITEMS[d.id].name))}</span><span class="decor-row-buttons"><button class="sky-button" data-action="move-decor" data-id="${d.uid}">Move</button><button class="soft-button" data-action="turn-decor" data-id="${d.uid}" aria-label="Turn" title="Turn">↻</button><button class="soft-button" data-action="remove-decor" data-id="${d.uid}">Pack away</button></span></div>`).join('')||'<p class="muted">A fresh canvas.</p>'}</div>${state.decorations.length?'<p class="muted decor-tip">Tip: tap a decoration in your garden to move, turn or pack it away.</p>':''}<button class="soft-button" data-action="decor-shop">Browse decorations</button>`,'YOUR HOME');
}
/**
 * Placing a garden bed kit or a decoration (reference decor.startPlace/moveGhost/rotate/confirm): a see-through model
 * 2.2 m ahead of the explorer, turned to their facing in 45° steps; taps on the ground move it, ↻ turns it 45°, ✔ Place
 * puts it down where the spot is free, and the ghost and bar turn red where it is not.
 */
function beginPlacement(id:string){if(visiting)return;if(state.planet!=='home'){toast('Decorations belong at home. Return to your garden first.','🏡');return;}
  const item=M.ITEMS[id],bed=item?.type==='placeable';if(!item||!state.bag[id])return;
  if(bed&&state.plots.length>=M.MAX_PLOTS){toast(`Your garden already has the maximum ${M.MAX_PLOTS} beds.`,'🌱');return;}
  if(!bed&&state.decorations.length>=M.MAX_DECORATIONS){toast(`Your garden already holds ${M.MAX_DECORATIONS} decorations.`,'🏡');return;}
  if(bed&&!state.settings.placeBeds){autoPlaceBed();return;}
  closeDialog();const step=Math.PI/4;
  placement={id,rotation:Math.round(world.facing/step)*step+Math.PI,x:0,z:0,ok:false};
  $('#placement-bar').hidden=false;document.body.classList.add('placing');$('#placement-name').innerHTML=localizeHtml(`Place <b>${esc(t(item.name))}</b>: tap the garden to choose a spot`);
  movePlacement(world.position.x+Math.sin(world.facing)*2.2,world.position.z+Math.cos(world.facing)*2.2);
  if(bed)toast('Tap an empty spot in the garden to choose where, then press ✔ Place.','👆');
}
/** Moving a placed decoration or bed (decor-move.ts): the same bar and ghost, starting where the item stands and as it is turned; the item is lifted meanwhile and ✕ / Esc sets it back. */
function beginMove(target:MoveTarget){const start=visiting?null:moveStart(state,target);if(!start){if(visiting||state.planet!=='home')toast('Decorations belong at home. Return to your garden first.','🏡');return;}
  if(placement)cancelPlacement();closeDialog();decorMenu.close();world.liftPlaced(target);
  placement={id:start.id,rotation:start.rotation,x:start.x,z:start.z,ok:false,move:target};
  $('#placement-bar').hidden=false;document.body.classList.add('placing');$('#placement-name').innerHTML=localizeHtml(`Move <b>${esc(t(start.name))}</b>: tap the garden to choose a spot`);
  movePlacement(start.x,start.z);
}
function cancelPlacement(){placement=null;$('#placement-bar').hidden=true;document.body.classList.remove('placing');$('#placement-bar').classList.remove('bad');world.placementGhost(null);if(world.lifted)world.liftPlaced(null);}
function movePlacement(x:number,z:number){
  if(!placement)return;placement.x=Math.round(x*100)/100;placement.z=Math.round(z*100)/100;const {id,rotation,move}=placement;
  placement.ok=move?moveSpotOk(state,move,placement.x,placement.z,rotation)&&(move.kind==='bed'||!world.blocked(placement.x,placement.z)):M.ITEMS[id]?.type==='placeable'?M.bedSpotOk(state,placement.x,placement.z,rotation):M.decorSpotOk(state,placement.x,placement.z)&&!world.blocked(placement.x,placement.z);
  world.placementGhost(placement);$('#placement-bar').classList.toggle('bad',!placement.ok);
  $('#placement-hint').textContent=t(placement.ok?'':'Blocked here or outside the fence');
}
function rotatePlacement(){if(!placement)return;placement.rotation=(placement.rotation+Math.PI/4)%(Math.PI*2);movePlacement(placement.x,placement.z);tone('pop');}
async function confirmPlacement(){
  if(!placement)return;const {id,x,z,rotation,ok,move}=placement,item=M.ITEMS[id];
  if(!ok){toast('Can’t place it here (blocked by something or outside the fence).','❌');return;}
  if(move){const intent=moveIntent(move,x,z,rotation);if(!await perform(intent.type,intent.payload)){movePlacement(x,z);return;}
    cancelPlacement();tone('success');toast(t('{item} moved.',{item:t(move.kind==='bed'?'Garden bed':item.name)}),move.kind==='bed'?'🌱':'🏡');return;}
  // The kit pays for the bed: without one expandGarden would charge energy, so a vanished item just ends placement.
  if(!state.bag[id]){cancelPlacement();return;}
  if(!await perform('placeDecoration',{id,x,z,rotation})){movePlacement(x,z);return;}
  cancelPlacement();
  if(item.type==='placeable'){world.syncCrops();plantBurst(state.plots.length-1);tone('plant');toast('A new garden bed! Tap it to plant.','🌱');}
  else{world.syncDecorations();tone('success');toast(`${t(item.name)} placed.`,'🏡');}
}
function placeAt(x:number,y:number){const point=world.groundPoint(x,y);if(placement&&point)movePlacement(point.x,point.z);}
/** Turn: a placed decoration turns 45° where it stands (decor-move.ts turnIntent). */
async function turnDecor(uid:string){const intent=turnIntent(state,uid);if(!intent||!await perform(intent.type,intent.payload))return false;world.syncDecorations();tone('pop');return true;}
/** Pack away: a placed decoration goes back into the bag. */
async function packDecor(uid:string){const d=state.decorations.find(d=>d.uid===uid);if(!d||!await perform('removeDecoration',{uid}))return false;world.syncDecorations();tone('poof');toast(t('{item} is back in your bag.',{item:t(M.ITEMS[d.id]?.name??d.id)}),'🎒');return true;}

/** Star-map routes for the current save: easiest first, with locks and the recommended pick. */
function starRoutes(){return planRoutes(starRouteInput());}
function starRouteInput(){return ({from:state.planet,level:state.level,discovered:state.discovered,levels:Object.fromEntries(Object.entries(M.PLANETS).map(([id,p])=>[id,p.level])) as Record<M.PlanetId,number>});}
/** The starship's star map: every planet easiest first; pick an open one and the autopilot flies you there. */
function planets(){
  const ready=state.energy>=M.LAUNCH_COST,all=Object.keys(M.PLANETS).length,routes=planRoutes({from:state.planet,level:state.level,discovered:state.discovered,levels:Object.fromEntries(Object.entries(M.PLANETS).map(([id,p])=>[id,p.level])) as Record<M.PlanetId,number>});
  const names=(ids:string[])=>ids.map(b=>t(ENEMY_TYPES[b]?.name??b)).join(', ');
  const card=(r:RouteOption)=>{
    const p=M.PLANETS[r.id],lv=`<span class="${state.level<r.level?'miss':''}">⭐ ${t('Lv {level}',{level:r.level})}</span>`;
    const why=r.lock==='here'?`<b class="planet-here">📍 ${t('You are here')}</b>`:r.lock==='undiscovered'?`<b class="route-lock">🔭 ${t('Not discovered yet')}</b>`:r.lock==='level'?`<b class="route-lock">🔒 ${t('Needs level {level}',{level:r.level})}</b>`:r.lock==='fuel'?`<b class="route-lock">⛽ ${t('Too far for one tank')}</b>`:!ready?`<b class="route-lock">ϟ ${t('Needs ϟ {amount}',{amount:M.LAUNCH_COST})}</b>`:`<b class="route-go">🚀 ${t('Fly here')}</b>`;
    const off=!!r.lock||!ready,cls=`planet-card route${r.lock?' locked':''}${r.recommended?' recommended':''}${r.lock==='here'?' here':''}`;
    if(!r.discovered)return `<button class="${cls} mystery" data-action="fly-to" data-kind="${r.id}" disabled aria-label="${esc(t('Mysterious planet'))}"><span class="planet-ball">❓</span><span class="route-info"><b class="route-name">${t('Mysterious planet')}</b><span class="planet-tags">${lv}</span><small>${t('Fly out and follow the ? on the radar to find it.')}</small></span>${why}</button>`;
    return `<button class="${cls}" data-action="fly-to" data-kind="${r.id}" ${off?'disabled':''} aria-label="${esc(t(p.name))}"><span class="planet-ball" style="background:radial-gradient(circle at 32% 30%,${p.grad[0]},${p.grad[1]} 60%,${p.grad[2]})">${p.icon}</span><span class="route-info"><b class="route-name">${t(p.name)}${r.recommended?` <i class="route-best">★ ${t('Recommended')}</i>`:''}</b><span class="planet-tags">${lv}${r.lock==='here'?'':`<span>📏 ${r.distance} · ⛽ ${r.fuel}</span>`}</span><small>🐾 ${names([...new Set(p.spawns.map(s=>s[0]))])}</small><small>👑 ${names(p.bosses)}</small></span>${why}</button>`;
  };
  openDialog('travel','Starship Sprout',`<div class="starmap-fuel"><span>⛽</span><div><strong>Tank: ϟ ${M.LAUNCH_COST}</strong><small>You have ϟ ${state.energy}</small></div><button class="primary launch-button" data-action="launch" ${ready?'':'disabled'}>${ready?'🚀 Take off!':`Needs ϟ ${M.LAUNCH_COST}`}</button></div>
    <p class="intro">${t('Pick a planet and the autopilot flies you there and lands, or take off and fly it yourself.')}</p>
    <h3 class="starmap-title">🔭 Discovery log · ${state.discovered.length} / ${all} · ${t('easiest first')}</h3><div class="planet-grid route-list">${routes.map(card).join('')}</div>`,'STAR MAP','🚀');
}
function map(){openDialog('map','Every path is a possibility',`<p class="intro">Choose a place and your explorer will walk there.</p><div class="map-illustration"><div class="map-path"></div><span class="map-house">🏡</span><span class="map-trees">🌳 🌲 🌳</span><span class="map-garden">🌱 🌱</span><span class="map-pond">🎣</span><span class="map-rocket">🚀</span><span class="map-stall">🧺</span><b>Clover Village</b></div><div class="map-destinations">${(state.planet==='home'?[['plot','🌱','Garden'],['sell','🧺','Market'],['shop','🛍️','Outfitters'],['fish','🎣','Pond'],['upgrade','💎','Crystal'],['craft','🔨','Workshop'],['chest','📦','Storage'],['travel','🚀','Rocket']]:[['mine','💎','Crystal vein'],['travel','🚀','Rocket']]).map(([kind,icon,name])=>`<button class="soft-button" data-action="go" data-kind="${kind}">${icon} ${name}</button>`).join('')}${(world.planet==='home'?[['forest','🍄 Mushroom Forest'],['meadow','🌊 Lake Meadow'],['swamp','🌿 Chomper Swamp'],['canyon','🏜️ Redrock Canyon']]:[['wild','Explore the wild']]).map(([kind,label])=>`<button class="soft-button" data-action="wild" data-kind="${kind}">${label}</button>`).join('')}</div><p class="fineprint">${state.discovered.length} of 9 worlds discovered · ${chooseOwnPathHint()}</p>`,'YOUR EXPLORER’S MAP');}
// Tester code (tester.ts): solo only, so the online server never sees these rules.
function testerOnline(){return !!actionHandler||!!persistence;}
const testerTry=Tester.attemptLimiter(undefined,undefined,Tester.savedTries());let testerOpen=false;
function testerMore(){return `<details class="settings-more"${testerOpen||Tester.isTester(state)?' open':''}><summary>More</summary><div class="settings-row"><div><strong>Tester code</strong><small>${testerOnline()?'Tester code works in solo play':Tester.isTester(state)?'Tester mode is on':'For testing items and performance'}</small></div><div class="button-row tester-code"><input id="tester-code" type="password" autocomplete="off" maxlength="64" aria-label="Tester code" ${testerOnline()?'disabled':''}><button class="soft-button" data-action="tester-apply" ${testerOnline()?'disabled':''}>Apply</button></div></div>${Tester.isTester(state)&&!testerOnline()?'<div class="button-row"><button class="primary" data-action="tester-shop">🧪 <span>Tester shop</span></button><button class="soft-button" data-action="tester-exit">Exit tester mode</button></div>':''}</details>`;}
function testerShop(){openDialog('tester','Tester shop',Tester.testerShopHtml(state,art),'TESTER','🧪');}
/** Runs a tester rule on the solo save, then saves and redraws like perform() does offline. */
function testerDo(rule:(s:M.SaveState)=>boolean){if(testerOnline()){toast(t('Tester code works in solo play'),'💭');return false;}const before=state.level;if(!rule(state))return false;state.savedAt=Date.now();levelCheck(before);save();updateHud();tone('success');return true;}
async function testerApply(){testerOpen=true;if(testerOnline()){toast(t('Tester code works in solo play'),'💭');return;}
  const input=document.querySelector<HTMLInputElement>('#tester-code'),code=input?.value??'';if(!code.trim())return;
  if(!testerTry()){toast(t('Too many tries. Wait a minute and try again.'),'⏳');return;}
  if(!(await Tester.codeMatches(code))){if(input)input.value='';toast(t('That code is not quite right.'),'💭');return;}
  testerDo(Tester.unlockTester);toast(t('Tester mode on: {count} energy',{count:Tester.TESTER_ENERGY.toLocaleString()}),'🧪');settings();}
function restoreBackupRow(){return restoreRowHtml(saveGuard,activeKey());}
function settings(){openDialog('settings','Your little preferences',`<div class="settings-row"><div><strong>Language</strong><small>Choose your language</small></div>${languageSelector('settings')}</div><div class="settings-row"><div><strong>Full screen</strong><small>Fill the whole screen; press again to leave.</small></div><button class="toggle ${document.fullscreenElement?'on':''}" role="switch" aria-checked="${!!document.fullscreenElement}" aria-label="Full screen" data-action="fullscreen"></button></div>${installRowHtml(t)}${restoreBackupRow()}${audioRowsHtml(state.settings)}${settingsExtrasHtml('audio')}${inbox.settingHtml()}<div class="settings-row"><div><strong>AI neighbours</strong><small>Friendly explorers who fight in the wild, make friends and give gifts. Always off while you play online.</small></div><button class="toggle ${neighboursOn()?'on':''}" role="switch" aria-checked="${neighboursOn()}" aria-label="AI neighbours" data-action="neighbours"></button></div>${controlsSectionHtml(controls.view(),`<div class="settings-row"><div><strong>Show joystick</strong><small>Drag the stick to walk in any direction. It stands opposite the skill buttons.</small></div><button class="toggle ${joystickEnabled()?'on':''}" role="switch" aria-checked="${joystickEnabled()}" aria-label="Show joystick" data-action="move-pad"></button></div>`,keyboardSettings())}<div class="settings-row"><div><strong>Graphics</strong><small>${graphics.setting==='auto'?`Automatic · now ${QUALITY[graphics.level].label}`:QUALITY[graphics.level].label} · ${graphics.ratio.toFixed(2)}× resolution${graphics.fps?` · ${Math.round(graphics.fps)} fps`:''}</small></div><div class="segmented" role="radiogroup" aria-label="Graphics quality">${(['auto','high','medium','low'] as QualitySetting[]).map(q=>`<button role="radio" aria-checked="${graphics.setting===q}" class="${graphics.setting===q?'on':''}" data-action="graphics" data-kind="${q}">${q==='auto'?'Auto':QUALITY[q].label}</button>`).join('')}</div></div><div class="settings-row"><div><strong>Camera angle</strong><small>${cameraPitch()>=CAMERA_PITCH.max?'Looking down from above':'A lower view shows more of the world and may run a little slower'}</small></div><div class="camera-angle"><div class="volume-control"><input type="range" min="${CAMERA_PITCH.min}" max="52" step="1" value="${Math.round(cameraPitch())}" data-camera-pitch aria-label="Camera angle"><output data-camera-pitch-out>${Math.round(cameraPitch())}°</output></div><div class="segmented" role="group" aria-label="Camera angle presets">${(Object.keys(CAMERA_PITCH.presets) as CameraPreset[]).map(v=>`<button aria-pressed="${cameraPitch()===CAMERA_PITCH.presets[v]}" class="${cameraPitch()===CAMERA_PITCH.presets[v]?'on':''}" data-action="camera-view" data-kind="${v}">${({classic:'Classic',tilted:'Tilted',low:'Low',lower:'Lower',lowest:'Lowest'})[v]}</button>`).join('')}</div></div></div><div class="settings-row" id="render-res-row"><div><strong>Render resolution</strong><small>${graphics.resolution==='auto'?(graphics.mobile?'Light on phones, like the original':'Follows the Graphics setting'):({sharp:'Crisp, but phones work harder',balanced:'Smoother play and a cooler phone',saver:'Fewest pixels for the longest battery'} as Record<string,string>)[graphics.resolution]}${typeof innerWidth==='number'?` · ${innerWidth*graphics.ratio|0}×${innerHeight*graphics.ratio|0} px`:''}</small></div><div class="segmented" role="radiogroup" aria-label="Render resolution">${RESOLUTION_SETTINGS.map(r=>`<button role="radio" aria-checked="${graphics.resolution===r}" class="${graphics.resolution===r?'on':''}" data-action="render-res" data-kind="${r}">${r==='auto'?'Auto':RESOLUTION[r].label}</button>`).join('')}</div></div><div class="settings-row"><div><strong>Difficulty</strong><small>${M.DIFFICULTY_NOTE[M.difficultyOf(state)]}${world.roomDifficulty&&world.roomDifficulty!==M.difficultyOf(state)?` <span class="host-difficulty">${esc(t('Host difficulty: {level}',{level:t(M.DIFFICULTY_LABEL[world.roomDifficulty])}))}</span>`:''}</small></div><div class="segmented" role="radiogroup" aria-label="Difficulty">${M.DIFFICULTIES.map(d=>`<button role="radio" aria-checked="${M.difficultyOf(state)===d}" class="${M.difficultyOf(state)===d?'on':''}" data-action="difficulty" data-kind="${d}">${M.DIFFICULTY_LABEL[d]}</button>`).join('')}</div></div><div class="settings-row"><div><strong>Place new beds myself</strong><small>Off: a new garden bed goes down by itself next to the garden</small></div><button class="toggle ${state.settings.placeBeds?'on':''}" role="switch" aria-checked="${!!state.settings.placeBeds}" aria-label="Place new beds myself" data-action="place-beds"></button></div><div class="settings-row"><div><strong>Camera distance</strong><small>See more of your little world</small></div><div class="button-row"><button class="soft-button" data-action="zoom-in" aria-label="Zoom in">−</button><span id="zoom-value">${Math.round(world.zoom*100)}%</span><button class="soft-button" data-action="zoom-out" aria-label="Zoom out">＋</button></div></div>${settingsExtrasHtml('comfort')}${testerMore()}${pairSettingHtml(state,t)}<div class="settings-row"><div><strong>${t('Keep backpack on defeat')}</strong><small>${t('Keep carried items when defeated. Existing dropped bags stay recoverable.')}</small></div><button class="toggle ${M.keepsBag(state)?'on':''}" role="switch" aria-checked="${M.keepsBag(state)}" aria-label="${t('Keep backpack on defeat')}" data-action="keep-bag"></button></div><div class="save-note">🌱 <span>Your progress saves automatically ${persistence?'to your online account':'in this browser'}.${saveFailed?' Storage is unavailable. Keep this tab open to preserve this session.':''}</span></div><div class="button-row"><button class="soft-button" data-action="help">How to play</button><button class="text-button danger" data-action="reset-confirm">Start a new adventure</button></div><p class="fineprint">Zoo Garden · progress saved on this device when offline</p>`,'SETTINGS');}
// The guide's text is fetched the first time it opens, not with the page (FIX-PLAN 2.3); a failed fetch retries on the next tap.
let HELP_TOPICS:typeof import('./help-topics.ts').HELP_TOPICS=[];
function help(){if(!HELP_TOPICS.length){void import('./help-topics.ts').then(m=>{HELP_TOPICS=m.HELP_TOPICS;help();},()=>{});return;}openDialog('help','A small guide to a big world',`<div class="help-grid">${HELP_TOPICS.filter(([,title])=>title!=='Attack and four specials'&&(airOn()||title!=='Jump and air combat'&&title!=='Power strike'&&title!=='Untouched streak')).map(row=>airOn()&&row[1]==='Four skills'?HELP_TOPICS.find(r=>r[1]==='Attack and four specials')??row:row).map(([icon,title,body])=>`<div><span>${icon}</span><h3>${esc(t(title))}</h3><p>${esc(t(body))}</p></div>`).join('')}</div>${disguiseTableHtml()}<div class="button-row"><button class="soft-button" data-action="fullscreen">⛶ ${t('Fullscreen')}</button></div>`,'MAKE YOURSELF AT HOME');}
/** Help: every disguise from strongest to weakest. A disguise costs ten energy per point of its all-round strength (tests/disguise-price.test.ts), so the price is the power. */
function disguiseTableHtml(){
  const rows=Object.keys(M.DISGUISES).map(id=>({id,price:M.ITEMS[id]?.price??0})).filter(r=>r.price>0).sort((a,b)=>b.price-a.price||a.id.localeCompare(b.id));
  return `<section class="help-table"><h3>🎭 ${esc(t('Disguises by strength'))}</h3><p>${esc(t('Stronger disguises cost more: ten energy for each point of all-round strength. Open the Village Almanac to see what each one is best at.'))}</p><table><thead><tr><th>#</th><th>${esc(t('Disguise'))}</th><th>${esc(t('Strength'))}</th><th>${esc(t('Price'))}</th></tr></thead><tbody>${rows.map((r,i)=>`<tr${state.gear.disguise===r.id?' class="worn"':''}><td>${i+1}</td><td>${art(r.id,M.ITEMS[r.id].icon)} ${esc(t(M.ITEMS[r.id].name))}</td><td>${r.price/10}</td><td>ϟ ${r.price}</td></tr>`).join('')}</tbody></table></section>`;
}

// Fishing happens in the world: no panel, just the pond, the line and a big Reel button.
let fishPond:Entity|null=null,recastUntil=0;
const fishingView=new FishingView(world.scene,world.fx!,fishKit,sound=>tone(sound));
// The mystery shadow is called only while fishing (fishing.ts attractMystery): offline this caller decides, online the server's does and this one mirrors it for the view.
let mysteryCaller=newMysteryCaller();
/** A mystery that came and was not landed: one try used; after the last one the shadow sinks away. */
function mysteryGotAway(f:FishingRound){if(!f.mysteryOut)return;f.mysteryOut=false;if(mysteryMissed(mysteryCaller))fishingView.dropMystery(f.pondId);}
// Ponds burst and fish leap when a big move lands on the water (pond-splash.ts): looks only, nothing is saved or sent.
const pondSplash=new PondSplash({root:()=>world.interior?null:world.scene,fx:()=>world.fx??null,now:()=>world.time,reduced:()=>!!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  ponds:()=>world.interior?[]:world.outdoorEntities.filter(e=>e.kind==='fish'&&e.pond).map(e=>({id:e.id,x:e.x,z:e.z,r:e.pond!.rx,surface:e.pond!.surface,waterId:e.waterId??state.planet})),
  fish:species=>fishKit.ready?fishingView.makeFish(species):null,species:waterId=>{const pool=(M.FISH_WEIGHTS[waterId]??M.FISH_WEIGHTS.home).filter(([id])=>M.FISH[id]?.rarity!=='junk');return pool[Math.floor(Math.random()*pool.length)]?.[0]??'fish_carp';}});
// Swings and skills in the village get a harmless, playful answer (village-fun.ts): leaves shake from a tree, dust from a fence or a stall, hearts from a friend.
const villageFun=new VillageFun(()=>world.fx??null,()=>world.time);
/** What a swing may meet: the village trees, and the things standing about (not creatures, not ponds: pond-splash.ts answers those). Built per press only. */
function pokeThings(){const out:PokeThing[]=[];for(const tr of world.villageTrees??[])out.push({id:tr.uuid,kind:'tree',x:tr.position.x,z:tr.position.z,r:.9,obj:tr});
  for(const e of world.outdoorEntities)if(e.kind!=='enemy'&&e.kind!=='fish'&&e.mesh.visible)out.push({id:e.id,kind:e.kind==='friend'||e.kind==='animal'?'happy':'bump',x:e.x,z:e.z,r:e.kind==='plot'?.8:Math.min(e.radius,2.4)});return out;}
/** A swing with no creature in reach: a pond at the edge splashes, else the thing in front answers, else the village fence. True when something answered. */
function pokeScenery(reach:number){
  if(world.interior)return false;const x=world.position.x,z=world.position.z,f=world.facing;
  if(pondSplash.swing(x,z,f,reach))return true;
  const thing=pokeTarget(pokeThings(),x,z,f,reach);if(thing)return villageFun.poke(thing,x,z);
  const fence=world.planet==='home'?fencePoint(x,z,18,reach):null; // the fence has gaps at the four gates
  if(fence&&Math.abs(Math.sin(2*Math.atan2(fence.z,fence.x)))>=.32)return villageFun.poke({id:'fence:'+Math.round(Math.atan2(fence.x,fence.z)*8),kind:'bump',x:fence.x,z:fence.z,r:.2},x,z);
  return false;}
/** A skill's area landing in the village shakes the trees it reaches. */
function pokeEffect(e:CombatEffect){if(e.quiet||e.kind!=='ring'||!(e.radius>=1)||world.interior||!world.villageTrees?.length)return;for(const tr of world.villageTrees)if(Math.hypot(tr.position.x-e.x,tr.position.z-e.z)<=e.radius+.9)villageFun.poke({id:tr.uuid,kind:'tree',x:tr.position.x,z:tr.position.z,r:.9,obj:tr},e.x,e.z);}
// Breakable trees and stones on the Ice planet (breakables.ts): solo the ledger here decides, online the server does.
const breakables=mountBreakables({world,state:()=>state,online:()=>!!actionHandler,send:(id,source)=>emitAction({kind:'scenery',scenery:{id,source}}),addItem:(id,n)=>M.addItem(state,id as M.ItemId,n),changed:()=>{save();updateHud();},toast,tone,t:(k,v)=>t(k,v)});
/** Attack with no creature in reach: the nearest breakable piece in front within the weapon's reach is struck (a swing, or a shot from a gun). */
function chopScenery(){const weapon=M.weaponStats(state);if(weapon.kind==='rod')return false;const gun=weapon.kind==='gun',piece=breakables.chopTarget(world.position,world.facing,gun?Math.min(10,(weapon.range??8)+1):Math.max(1.6,weapon.range??1)+.6);if(!piece)return false;
  world.facing=Math.atan2(piece.x-world.position.x,piece.z-world.position.z);combatTimers.attackCooldown=(weapon.cd??.4)/Math.max(.2,1+M.activeStats(state).haste);world.playerAttack(weapon.kind);tone(gun?'shoot':weapon.kind==='sword'?'swing':'punch');
  if(gun)world.fx?.spark({x:piece.x,y:1.1,z:piece.z},1,.1);breakables.strike(piece.id,gun?'shot':'melee');return true;}
const huntingView=new FishHuntingView(world.scene,fishingView);
const guardianView=new LakeGuardianView(world.scene,fishingView);
let huntingPending:{owner:M.SaveState;scene:typeof world.root}|null=null;
// The garden helper (helper.ts rules, helper-view.ts walking and poses, helper-ui.ts panels).
const helperView=new HelperView();world.scene.add(helperView.group);
function helperDialog(){if(visiting)return;openDialog('helper','Garden helper',helperPanel(state,{esc,mini,picture:iconUrl('helper.webp')}),'GARDEN HELPER','🤖');}
const helperPending=new Set<string>();
/** The empty bed whose seed list the player has open: no helper plants it until the panel closes (auto-plant.ts). */
function heldBed(){return modal==='plant'&&!visiting?activePlot:undefined;}
function helperAction(kind:'helperHarvest'|'helperPlant',i:number){
  if(kind==='helperPlant'&&(!autoPlanting(state)||i===heldBed()))return false; // switched off, or the player took the bed, while Bolt was walking to it
  const effect=(crop:M.CropId|undefined|null)=>{if(crop){if(kind==='helperHarvest')harvestBurst(i,crop,'worker');else{plantBurst(i,'worker');if(gainShows('worker'))tone('pop');}world.syncCrops();}return !!crop;};
  if(!actionHandler)return effect(change(()=>{try{return applyGameAction(state,{type:kind,payload:{index:i,away:explorerOut()}}) as M.CropId;}catch{return null;}}));
  const key=kind+':'+i;if(helperPending.has(key))return false;helperPending.add(key);
  void perform<M.CropId>(kind,{index:i,away:explorerOut()},{quiet:true}).then(effect).finally(()=>helperPending.delete(key));return true;
}
const helperHarvest=(i:number)=>helperAction('helperHarvest',i),helperPlant=(i:number)=>helperAction('helperPlant',i);

const farmHelperView=new FarmHelperView();world.scene.add(farmHelperView.group);
function farmHelperContext(){return started&&!document.hidden&&!flight&&!visiting&&(!actionHandler||network.role!==null)&&world.planet==='home'&&world.state===state?world.root:null;}
function farmHelperDialog(){if(visiting||world.planet!=='home'||!M.penBuilt(state))return;openDialog('farm-helper','Animal pen helper',farmHelperPanel(state,iconUrl('helper.webp')),'ANIMAL PEN','🤖');}
const farmHelperController=new FarmHelperController({state:()=>state,context:farmHelperContext,perform:workPerform,completed(result,catchUp){
  farmCollectFeedback(result.collected,undefined,'worker');for(const uid of result.fed)feedBurst(uid,'worker');
  if(result.fed.length&&gainShows('worker'))tone('pop');
  if(catchUp&&(result.collected.length||result.fed.length))toast(t('Your animal helper collected {count} products and fed {fed} animals.',{count:result.collected.length,fed:result.fed.length}),'🤖');
  if(result.restocked?.length){const r=Restock.restockSummary(result.restocked);toast(t('Pen robot restocked {animals} for ϟ {spent}.',r),'🔁');}
  if(modal==='pen')penDialog();
}});
// Rescued friends (friends.ts rules, friend-crew.ts cages/following/jobs, friend-view.ts looks, friend-ui.ts panel).
setFriendDresser((color,gear,look)=>world.friendAvatar(color,gear,look));
const helperChat=new ChatBubbles(world,()=>!started||modal!=='');
const friendsHomeTold=new Set<string>(),crew=new FriendCrew({world,chat:helperChat,own:()=>state,visiting:()=>!!visiting,flying:()=>!!flight||world.boarded,started:()=>started,
  robotBed:()=>helperView.task?.index,robotAnimal:()=>farmHelperView.task?.uid,heldBed,animalAt:uid=>world.farmView?.positionOf(uid)??undefined,perform:(type,payload)=>type==='rescueFriend'?perform(type,payload):workPerform(type,payload), // a rescue is the player's own tap; the rest are the friends' own jobs
  rescued(id,at){emit('rescue',{id,at});const [hi,story]=RESCUE_LINES[id];tone('victory');world.fx?.burst({x:at.x,z:at.z},{n:30,color:['#ffe66d','#ffffff',FRIENDS[id].tint],size:.14,speed:5,up:6,y:.8});floating(hi,at.x,at.z,'level',1.4);if(!world.story?.tells(id))toast(t(story),'💖');},
  locked(id){toast(lockedHint(id),'🔒');},
  worked(id,task,r,at){
    if(task.kind==='harvest'){harvestBurst(task.index,Object.keys(r.raw)[0]??'carrot','worker',at);world.syncCrops();}else if(task.kind==='plant'){plantBurst(task.index,'worker');world.syncCrops();}
    else if(task.kind==='feed')feedBurst(task.uid,'worker');else farmCollectFeedback(r.collected??[],at,'worker',at);
    if(!gainShows('worker'))return;
    for(const [item,n] of Object.entries(r.cooked))gainItem(item,n);
    if(Object.keys(r.cooked).length)tone('pop');
  },
  grew(id,stage){toast(t('{name} grew up! Now {share} of your height.',{name:t(FRIENDS[id].name),share:String(GROWTH[stage].height)}),'🌱');tone('success');},
  arrived(ids){toast(t('{names} reached Clover Village and went to work!',{names:ids.map(id=>t(FRIENDS[id].name)).join(', ')}),'🏡');void friendsCatchUp();for(const id of ids)if(!friendsHomeTold.has(id)&&emit('friendHome',{id}))friendsHomeTold.add(id);}});
const nameplates=new Nameplates(world,()=>!started||modal!=='');
frameListeners.add(dt=>{crew.update(dt);helperChat.frame(dt);nameplates.frame();});
function friendDialog(id:FriendId){openDialog('friend',FRIENDS[id].name,friendPanel(world.state,id),'RESCUED FRIEND',{garden:'🌱',farm:'🐄',cook:'🍳'}[FRIENDS[id].role]);}
async function friendsCatchUp(){if(!(state.friends??[]).some(f=>f.home&&!f.paused))return;const r=await workPerform<Partial<Record<FriendId,{jobs:number;cooked:number}>>>('friendsCatchUp');const jobs=Object.values(r??{}).reduce((n,v)=>n+(v?.jobs??0),0);if(jobs){const text=t('While you were away, your friends did {count} jobs.',{count:jobs});if(!welcomeBack?.absorb(text,'🤝'))setTimeout(()=>toast(text,'🤝'),3200);}}
const storedNote=initStoredNote({state:()=>state,home:()=>started&&!visiting&&!flight&&world.planet==='home'&&world.state===state&&!explorerOut(),perform,openChest:()=>storage(),t,name:id=>t(M.ITEMS[id as M.ItemId]?.name??id),took:n=>{tone('click');toast(t('Took {count} items from the chest.',{count:n}),'📦');},covered:()=>!!modal},app);frameListeners.add(dt=>storedNote.frame(dt));
let friendsHome=false;frameListeners.add(()=>{const home=started&&!visiting&&!flight&&world.planet==='home';if(started&&!home)tripSeen=true;if(home&&!friendsHome){if(tripSeen){tripBackUntil=Date.now()+120_000;tripSeen=false;}void friendsCatchUp();void helperCatchUp();}friendsHome=home;});
let farmHelperSettingsPending=false;
async function farmHelperSetting(type:'buyFarmHelper'|'upgradeFarmRestock'|'setFarmRestock'|'setFarmHelperPaused'|'setFarmHelperAutoFeed',payload:Record<string,unknown>={}){
  if(farmHelperSettingsPending||!farmHelperContext())return;
  const original=state,scene=world.root;farmHelperSettingsPending=true;
  try{const result=await perform(type,payload);if(state!==original||world.root!==scene||!farmHelperContext())return;
    if(type==='upgradeFarmRestock'&&result==='upgraded'){tone('coin');toast('Auto-restock upgraded!','🔁');}
    if(type==='buyFarmHelper'&&result==='bought'){farmHelperView.reset();tone('coin');toast('Your animal helper is ready! Automatic feeding starts off.','🤖');}
    if(modal==='farm-helper')farmHelperDialog();
  }finally{farmHelperSettingsPending=false;}
}
const rodTip=new Vector3();
/** Indoors the ponds are "far away": no ambient ripples (fx draws in the cottage's scene then, so they would ring among the furniture). */
const FAR_AWAY=new Vector3(1e4,0,1e4);
function tipPosition(){const tip=world.player.getObjectByName('rod-tip');if(tip){world.player.updateWorldMatrix(true,true);tip.getWorldPosition(rodTip);}else rodTip.set(world.position.x,1.4,world.position.z);return rodTip;}
function pondView(e:Entity):PondView{return {id:e.id,x:e.x,z:e.z,rx:e.pond!.rx,rz:e.pond!.rz,surface:e.pond!.surface,waterId:e.waterId??state.planet};}
function stockPonds(){pondSplash.clear();villageFun.clear();fishingView.attach(world.scene);fishingView.populate(world.outdoorEntities.filter(e=>e.kind==='fish'&&e.pond).map(pondView),waterId=>(M.FISH_WEIGHTS[waterId]??M.FISH_WEIGHTS.home).flatMap(([id,weight])=>Array(Math.max(1,Math.min(6,Math.round(weight/8)))).fill(id)),waterId=>{const pool=(M.FISH_WEIGHTS[waterId]??M.FISH_WEIGHTS.home).filter(([id])=>M.FISH[id].rarity!=='junk');return pool[Math.floor(Math.random()*pool.length)]?.[0]??'fish_carp';},pondStock);}
// Rod fish follow the harpoon slots' species so picking up hunting gear by the shore keeps the pond's look.
function pondStock(pond:PondView){const hunt=huntingPondAt(state.planet,pond.x,pond.z);return hunt?fishHuntTargets(hunt,0,state.hunting).map(t=>t.id):null;}
const formatSize=(cm:number)=>cm>=100?`${(cm/100).toFixed(2).replace(/\.?0+$/,'')} m`:`${cm} cm`;
function showReel(on:boolean,mode:'reel'|'cast'|'hunt'='reel'){const button=$('#reel-button');button.hidden=!on;button.classList.toggle('cast',mode==='cast');button.classList.toggle('hunt',mode==='hunt');button.classList.remove('bite','down');button.removeAttribute('aria-pressed');button.setAttribute('aria-label',t(mode==='hunt'?'Hunt a fish':mode==='cast'?'Cast':'Reel in the line'));$('#reel-text').textContent=t(mode==='hunt'?'Hunt':mode==='cast'?'Cast':'Reel');$('.reel-icon').textContent=mode==='hunt'?'🔱':'🎣';$('#hud').classList.toggle('fishing',on&&mode==='reel');$('#fish-hint').hidden=!(on&&mode!=='cast');}
function endFishing(message?:string,icon='🎣'){fishingEpoch++;const was=!!fishGame;if(fishGame){mysteryGotAway(fishGame);fishingView.dropMystery(fishGame.pondId);}if(fishGame?.ticket&&actionHandler)void perform('fishCancel',{ticketId:fishGame.ticket});fishGame=null;fishingView.cancel();world.fishing='idle';showReel(false);if(was&&message)toast(message,icon);}
/** Apply only actual changes: staying by the shore must not rebuild the avatar or save every frame. */
function applyContextWeapon(id:M.ItemId|null){
  if((state.gear.weapon??null)===id)return;
  if(!(id?M.equip(state,id):M.unequip(state,'weapon',true)))return;
  world.refreshPlayer();if(!actionHandler)save();updateHud();
}
function prepareCombatWeapon(){
  combatGearUntil=performance.now()+3000;
  if(fishGame)endFishing('Fishing line reeled in.');
  applyContextWeapon(contextGear.forCombat(state));
}
function updateContextWeapon(){
  if(!started||visiting||uiBlocked()||document.hidden)return;
  if(gearState!==state||gearPlanet!==state.planet){gearState=state;gearPlanet=state.planet;gearWater=false;combatGearUntil=0;}
  let shore=Infinity;
  for(const pond of world.entities)if(pond.kind==='fish'&&pond.pond)shore=Math.min(shore,Math.hypot(pond.x-world.position.x,pond.z-world.position.z)-pond.radius);
  // A one-metre buffer keeps tiny movements on the boundary from swapping gear repeatedly.
  gearWater=shore<=(gearWater?4:3);
  const fighting=!fishGame&&(world.selected?.kind==='enemy'||fightNear(world.enemies,world.position.x,world.position.z)||performance.now()<combatGearUntil);
  applyContextWeapon(contextGear.choose(state,{nearWater:gearWater,fighting,fishing:!!fishGame}));
}
function updateHunting(dt:number){
  if(huntingPending&&(huntingPending.owner!==state||huntingPending.scene!==world.root))huntingPending=null;
  const enabled=started&&!uiBlocked()&&!document.hidden&&!visiting&&!flight&&!fishGame&&state.hp>0&&!state.gear.disguise&&state.gear.weapon==='harpoon';
  const entity=enabled?world.entities.filter(e=>e.kind==='fish'&&e.pond&&Math.hypot(e.x-world.position.x,e.z-world.position.z)<=e.radius+3)
    .sort((a,b)=>Math.hypot(a.x-world.position.x,a.z-world.position.z)-a.radius-(Math.hypot(b.x-world.position.x,b.z-world.position.z)-b.radius))[0]:null;
  const pond=entity?huntingPondAt(state.planet,entity.x,entity.z):null;
  huntingView.update(dt,pond,state.hunting,fishKit.ready,world.root,state);
  const button=$('#reel-button');
  if(pond){
    if(button.hidden||!button.classList.contains('hunt'))showReel(true,'hunt');
    $('#fish-hint').textContent=t(huntingView.targets.length?'Tap a fish to throw your harpoon.':'Fish are returning soon.');
    button.classList.toggle('down',!!huntingPending||huntingView.now()-(state.hunting?.lastShotAt??0)<FISH_HUNT_COOLDOWN_MS);
  }else if(button.classList.contains('hunt'))showReel(false);
}
/**
 * The Lake Guardian (lake-guardian.ts) shows by the big meadow lake with any gear; holding the harpoon makes it a target
 * (FishHuntingView). A catch is read from the save (hunting.guardianAt), so offline and online replies celebrate alike.
 */
let guardianSeen:{owner:M.SaveState;at:number|undefined}|null=null;
function updateGuardian(dt:number){
  guardianView.attach(world.scene);
  const lake=started&&!visiting&&!flight&&!world.interior?guardianLake(state.planet,world.position):null,now=huntingView.now(),at=state.hunting?.guardianAt;
  if(guardianSeen?.owner===state&&at!==undefined&&at!==guardianSeen.at&&Math.abs(now-at)<10_000){
    const p=guardianView.position??world.position;guardianView.caught(p,lake?.surface??.3,world.fx);toast('You caught the Lake Guardian! It will come back for you tomorrow.','🎏');tone('victory');
  }
  guardianSeen={owner:state,at};
  if(guardianView.update(dt,lake,now,state.hunting,fishKit.ready,world.fx)==='surfaced'&&lake&&Math.hypot(lake.x-world.position.x,lake.z-world.position.z)<lake.rx+14)
    toast(state.gear.weapon==='harpoon'&&!state.gear.disguise?'The Lake Guardian has surfaced! Tap it to throw your harpoon.':'A glowing Lake Guardian is circling the lake. Only a harpoon can catch it.','🎏');
}
async function throwHarpoon(aim?:{x:number;z:number}){
  if(!started||uiBlocked()||visiting||flight||fishGame||huntingPending||state.gear.weapon!=='harpoon'||state.gear.disguise||combatTimers.attackCooldown>0)return;
  updateHunting(0);const pond=huntingView.pond;if(!pond)return;
  if(state.hunting&&huntingView.now()-state.hunting.lastShotAt<FISH_HUNT_COOLDOWN_MS)return;
  const from={x:world.position.x,z:world.position.z},target=huntingView.nearest(aim??from,from,M.ITEMS.harpoon.weapon!.range);
  if(!target){toast('No fish in reach. Move along the shore.','🐟');return;}
  const point=aim??{x:target.x,z:target.z},owner=state,scene=world.root,scope={owner,scene};
  huntingPending=scope;
  world.destination=null;world.route=[];world.moving=false;world.selected=null;world.ring.visible=false;
  world.facing=Math.atan2(point.x-from.x,point.z-from.z);
  try{
    const result=await perform<FishHuntResult>('fishHunt',{weaponId:'harpoon',pondId:pond.id,slot:target.slot,aim:point,from});
    if(!result||huntingPending!==scope||state!==owner||world.root!==scene||fishGame||flight||visiting||state.hp<=0||state.gear.disguise||state.gear.weapon!=='harpoon')return;
    huntingView.syncClock(result.serverNow);huntingView.throw(from,point);
    world.playerAttack('gun');combatTimers.attackCooldown=FISH_HUNT_COOLDOWN_MS/1000;tone('shoot');
    world.fx?.ring({...point,y:pond.surface+.02},{color:result.hit?'#ffe66d':'#bfe9ff',from:.15,to:.7,life:.5});
    if(result.hit){const item=M.ITEMS[result.id];floating(`${item.icon} ${t(item.name)} · ${formatSize(result.size)}`,point.x,point.z,'item');tone('success');}
    else floating(t('Missed! Aim at a fish.'),point.x,point.z,'xp');
  }finally{if(huntingPending===scope)huntingPending=null;}
}
function fish(pond?:Entity|null){
  pond??=world.entities.filter(e=>e.kind==='fish'&&e.pond).sort((a,b)=>Math.hypot(a.x-world.position.x,a.z-world.position.z)-a.radius-(Math.hypot(b.x-world.position.x,b.z-world.position.z)-b.radius))[0]??null;
  if(!pond?.pond||Math.hypot(pond.x-world.position.x,pond.z-world.position.z)>pond.radius+3){toast('Walk up to a pond to cast your line.','🎣');return;}
  if(swim.mode()!=='land'){toast('Step out onto the shore to fish.','🎣');return;}
  if(state.gear.weapon==='harpoon'&&!state.gear.disguise){const tap=world.pondTap?.id===pond.id?world.pondTap:undefined;world.pondTap=null;void throwHarpoon(tap);return;}
  const rodId=contextGear.forFishing(state);
  if(!rodId){openDialog('fish-help','A quiet moment by the water',`<div class="grow-illustration">🎣</div><p class="center">Keep a fishing rod in your backpack to cast your line. Your best rod is held automatically near water, and your combat weapon returns when you leave or fight.</p><p class="center">${esc(t('A bamboo rod costs ϟ {price} in the outfitters, under Supplies › Rods & tools.',{price:M.shopPrice(state,'rod')??20}))}</p><button class="primary wide" data-action="shop-rod">${esc(t('Visit the outfitters'))}</button>`,'FISHING');return;}
  applyContextWeapon(rodId);combatGearUntil=0;
  // Read the owned rod directly so a costume's combat skills cannot prevent casting.
  const rod=M.ITEMS[rodId].weapon!;
  fishPond=pond;fishingWater=pond.waterId??state.planet;
  // The tap on the water picks the cast point, near or far (the reference's plan()); a recast reuses the last spot.
  const water={x:pond.x,z:pond.z,r:pond.pond.rx},tap=world.pondTap?.id===pond.id?world.pondTap:lastCast?.id===pond.id?lastCast:water;world.pondTap=null;
  const {cast}=planCast(water,world.position,tap);lastCast={id:pond.id,...cast};
  const weights=M.FISH_WEIGHTS[fishingWater]??M.FISH_WEIGHTS.home,stats=M.activeStats(state),input=new FishingInput();input.ready=true;
  // Each fish that swims up is chosen then, with the worm/rod/luck bonus on rare and legendary fish.
  const choose=(bonus:number):FishPick|null=>{
    const round=fishGame;if(!round)return null;
    if(actionHandler){
      if(round.ready){const pick=round.ready;delete round.ready;round.mysteryOut=!!pick.mystery;return pick;}
      if(!round.pending){round.pending=true;
        void (async()=>{if(round.ticket){await perform('fishCancel',{ticketId:round.ticket});delete round.ticket;}
          if(fishGame!==round)return;
          const result=await perform<{ticketId:string;bait:boolean;pick:FishPick;mysterySpot?:{x:number;z:number};lineSeed?:number}>('fishStart',{water:fishingWater,rodId,cast:simulation.cast??cast});
          if(!result){if(fishGame===round)endFishing();return;}
          if(fishGame!==round){void perform('fishCancel',{ticketId:result.ticketId});return;}
          if(result.pick.mystery&&result.mysterySpot){const tries=mysteryCaller.active?.water===round.pondId?mysteryCaller.active.tries:0;mysteryCaller.active={water:round.pondId,...result.mysterySpot,tries};fishingView.callMystery(round.pondId,result.mysterySpot);}
          simulation.setBait(result.bait);if(result.lineSeed!==undefined)simulation.setLineSeed(result.lineSeed);
          round.ticket=result.ticketId;round.proof=new FishingProof(performance.now());round.ready=result.pick;round.pending=false;
        })();
      }return null;
    }
    const call=attractMystery(mysteryCaller,round.pondId,simulation.cast??cast,Date.now(),Math.random,water);
    if(call.spot)fishingView.callMystery(round.pondId,call.spot);
    const mysteryId=call.mystery?fishingView.mysteryIn(round.pondId):null;round.mysteryOut=!!mysteryId;
    if(mysteryId){const f=M.FISH[mysteryId];return {id:mysteryId,power:f.power,size:0,huge:false,mystery:true};}
    const selected=selectCatch(weights.map(([id,weight])=>{const f=M.FISH[id];return {id,weight:catchWeight(weight,f.rarity,bonus),min:f.size[0],max:f.size[1],junk:f.rarity==='junk'};}));return {...selected,power:M.FISH[selected.id].power};
  };
  const simulation=new FishingSimulation<FishPick>({quality:rod.quality??.3,steady:rod.steady===true,bait:(state.bag.worm??0)>0,luck:stats.luck,choose,approachFrom:p=>fishingView.approachDistance(p.id,!!p.mystery),water,cast,player:{x:world.position.x,z:world.position.z}});
  fishingEpoch++;fishGame={input,simulation,lastPhase:'cast',seen:{missed:0,bait:0,early:0},tooEarlyUntil:0,approach:0,pondId:pond.id};
  world.destination=null;world.route=[];world.moving=false;world.selected=null;world.ring.visible=false;world.facing=Math.atan2(cast.x-world.position.x,cast.z-world.position.z);
  world.fishing='cast';world.castT=.5;showReel(true);
  fishingView.begin(pondView(pond),tipPosition(),cast);
}
const FISH_HINTS:Record<string,string>={cast:'Casting…',wait:'Wait for a fish…',approach:'A fish is coming… wait!',nibble:'A nibble… not yet!',bite:'Bite! Press Reel!'};
function updateFishing(dt:number){
  const f=fishGame;if(!f)return;const sim=f.simulation;
  if(world.destination||world.route.length||world.moving||world.keys.size||world.joystickInput){endFishing('Fishing line reeled in.');return;}
  sim.update(dt,f.input.held);
  // Line strain (fishing.ts STRAIN): warn as the bar fills, then a strain that held goes into the proof (the server rolls it too).
  if(sim.strains>(f.seen.strains??0)){f.seen.strains=sim.strains;if(!sim.snapped){f.proof?.strain(performance.now(),sim.progress);floating('😮‍💨 The line held!',world.position.x,world.position.z,'xp');tone('reel');vibrate(25);}}
  if(sim.strained&&!f.strainWarned){f.strainWarned=true;floating('⚠️ Line strained!',world.position.x,world.position.z,'alert');tone('alert');}else if(!sim.strained&&sim.tension<.68)f.strainWarned=false;// re-arm 0.12 under STRAIN.warn
  if(f.proof&&(sim.phase==='hooked'||sim.phase==='caught'))f.proof.sample(performance.now(),f.input.held,sim.tension,sim.progress,sim.phase==='caught');
  if(sim.phase==='wait'&&f.lastPhase!=='wait')mysteryGotAway(f);
  if(f.ticket&&sim.phase==='wait'&&f.lastPhase!=='wait'){const ticket=f.ticket;delete f.ticket;delete f.proof;void perform('fishCancel',{ticketId:ticket});}
  if(f.proof&&performance.now()-f.proof.startedAt>175000){endFishing('This cast has expired. Cast again.');return;}
  // Worms are used at a missed bite, a snap, slack line and a catch (not when a fish just swims off).
  if(sim.baitUsed>f.seen.bait){const used=sim.baitUsed-f.seen.bait;f.seen.bait=sim.baitUsed;if(!actionHandler)change(()=>{for(let i=0;i<used;i++)M.removeItem(state.bag,'worm');});sim.setBait((state.bag.worm??0)>0);}
  if(sim.missedBites>f.seen.missed){f.seen.missed=sim.missedBites;toast('Missed the bite — wait for the next fish.','🎣');}
  if(sim.earlyPresses>f.seen.early){f.seen.early=sim.earlyPresses;f.tooEarlyUntil=sim.time+1.5;}
  if(sim.phase!==f.lastPhase){if(sim.phase==='bite')vibrate(40);f.lastPhase=sim.phase;}
  world.fishing=sim.phase==='cast'?'cast':sim.phase==='hooked'?'fight':'wait';
  $('#fish-hint').textContent=t(sim.phase==='wait'&&sim.time<f.tooEarlyUntil?'Too early! Wait for the bobber to sink.':sim.phase==='hooked'?(sim.strained?'Line strained! Let go!':sim.surge>0?'Surge! Let go!':sim.tension>.65?'Easy… let the line go':'Hold Reel to pull it in'):FISH_HINTS[sim.phase]??'');
  const button=$('#reel-button');button.classList.toggle('bite',sim.phase==='bite');button.classList.toggle('strained',sim.strained);button.classList.toggle('down',f.input.held);button.setAttribute('aria-pressed',String(f.input.held));
  if(!sim.finished)return;
  fishGame=null;world.fishing='idle';
  if(sim.phase==='escaped'){
    mysteryGotAway(f);
    if(f.ticket&&actionHandler)void perform('fishCancel',{ticketId:f.ticket});
    if(sim.snapped){fishingView.snap();setTimeout(()=>floating('Line snapped! 💔',world.position.x,world.position.z,'hurt'),250);}else fishingView.cancel();
    showReel(true,'cast');recastUntil=performance.now()+6000;toast(sim.reason,'💧');return;
  }
  showReel(false);void finishFishingCatch(f);
}
/** Commit the catch before the optional leap animation; travel/reloads must not erase earned loot. */
async function finishFishingCatch(f:FishingRound){
    const pick=f.simulation.pick!,caughtState=state,scene=world.root,epoch=fishingEpoch,online=!!actionHandler;
    let result:FishPick|undefined=pick;if(pick.mystery){mysteryLanded(mysteryCaller);f.mysteryOut=false;}
    if(online){result=await perform<FishPick>('fishFinish',{ticketId:f.ticket,telemetry:f.proof?.finish(performance.now())});}
    else if(pick.mystery)result={...resolveMysteryCatch({id:pick.id,max:M.FISH[pick.id].size[1]}),power:pick.power};
    if(state!==caughtState)return;
    const current=()=>state===caughtState&&world.root===scene&&fishingEpoch===epoch&&!fishGame;
    if(!result){if(current())fishingView.cancel();return;}
    const reward=result,item=M.ITEMS[reward.id],caught=M.FISH[reward.id];
    if(!online&&!change(()=>reward.mystery?M.grantMysteryCatch(state,reward.id,reward.size,reward.supergiant):M.grantCatch(state,reward.id,reward.size,reward.huge))){if(current()){fishingView.cancel();toast('There is no room for this catch.','🎒');}return;}
    emit('fishCatch',reward);
    if(!current())return;
    fishingView.land(()=>world.position,()=>{
      if(!current())return;tone('success');
      world.fx?.burst(world.position,{n:18,color:['#bfe9ff','#ffffff','#ffe66d'],glow:true,speed:4,up:6});
      floating(item.icon+' '+t(item.name),world.position.x,world.position.z,reward.supergiant?'item big':'item');
      if(caught&&caught.rarity!=='junk'&&reward.size>0)setTimeout(()=>floating((reward.supergiant?t('SUPERGIANT')+' ':reward.huge?t('HUGE')+' ':'📏 ')+formatSize(reward.size),world.position.x,world.position.z,reward.huge?'crit big':'xp'),350);
      if(reward.huge)world.fx?.shake(.3);
      {const m=caught&&reward.size>0?M.catchMultiplier(caught,reward.size,reward.huge):1;if(m>=1.5)setTimeout(()=>floating(t('×{n} size bonus',{n:m.toFixed(1)}),world.position.x,world.position.z,'level'),900);}
      if(reward.mystery)toast(reward.supergiant?'The mysterious shadow was a supergiant fish!':'A treasure was hiding beneath the question mark!',item.icon);
      else if(caught?.rarity==='legendary')toast(t('Legendary catch! {name}, {size}.',{name:t(caught.name),size:formatSize(reward.size)}),'👑');
      if(!fishGame){showReel(true,'cast');recastUntil=performance.now()+6000;}
    },{id:reward.id,supergiant:reward.supergiant,icon:item.icon,fish:!!caught});
}


world.onAlert=e=>{emit('creatureAlert',{enemy:e});sfx.graph.creatures||tone('alert');};world.onTelegraph=(enemy,time)=>{emit('telegraph',{enemy,time});}; // the beep, until the creatures have their own voices (creature-voices.ts sets graph.creatures when it has mounted)
// A blow on a boss lands with a deeper thud, and the one that breaks it (boss-stagger.ts) with a crack (sfx.ts).
world.onBossHit=(_e,broke)=>{tone('thud');if(broke)tone('break');};const pressBuffer=new PressBuffer();
world.onBuilt=()=>{if(fishGame)endFishing();stockPonds();minimap.invalidate();placeFlags.rebuild();};
stockPonds();
// fish.glb (153 KB) streams in once the explorer is within 30 m of the water's edge (or casts a line), then the ponds are restocked.
// Ponds out of sight keep their code stand-ins and cost no download.
{let fishKitAt=0;
frameListeners.add(()=>{if(fishKit.requested)return;const now=performance.now();if(now<fishKitAt&&!fishGame)return;fishKitAt=now+400;
  const p=world.position;if(!started||!fishGame&&!world.outdoorEntities.some(e=>e.kind==='fish'&&Math.hypot(e.x-p.x,e.z-p.z)<e.radius+30))return;
  void fishKit.load().then(()=>{if(fishKit.ready&&!fishGame)stockPonds();});});}
// The Blender explorer, gear and pets stream in after the world is playable.
// Gear and pet files load on demand as the explorer puts them on (see World.kitFor).
void heroKit.load().then(()=>{if(heroKit.ready)world.refreshAvatars();});
// The hero plate's face (hero-portrait.ts): a still picture of the explorer's head with its hat or disguise. It is looked at
// again only when the explorer is rebuilt (never per frame), and drawn only when that changed what the picture shows.
const heroFace=mountHeroFace(document.querySelector<HTMLElement>('#hud .avatar'),{spec:()=>heroKit.ready?{color:state.color,look:lookOf(state),gear:state.gear}:null,art:s=>world.avatarArt(s.gear,s.look),draw:s=>portraitShot(()=>world.portraitAvatar(s.color,s.gear,s.look)),busy:()=>world.selected?.kind==='enemy'||fightNear(world.enemies,world.position.x,world.position.z)});
{const rebuild=world.refreshPlayer.bind(world);world.refreshPlayer=()=>{rebuild();heroFace.sync();};heroFace.sync();if(import.meta.env.DEV||import.meta.env.VITE_PERF_HOOK)Object.assign(window,{__face:heroFace});}
// The cottage interior (house-ui.ts): the door, walking in and out, friends and their Dress panel.
const house=initHouse({world,started:()=>started,visiting:()=>!!visiting,blocked:uiBlocked,perform:(type,payload)=>perform(type,payload),openDialog,closeDialog,modal:()=>modal,toast,tone:kind=>tone(kind as Parameters<typeof tone>[0]),ownGear:()=>{bagMode='wardrobe';inventory();},looks:()=>lookShop.open(),bench:()=>void openBench(),quests,soundOn:()=>syncAudio(state.settings).musicVolume>0,iconUrl:id=>`${iconUrl(`items/${id}.webp`)}`});
// The bedroom mirror's Look shop (look-shop.ts): body styles bought with energy, previewed like gear try-on.
// A tap on an indoor label picks its thing, like a tap on the thing (labels themselves never take pointer events).
house.house.labelBox=id=>{const a=labelAnchors.get(id);return a&&!a.off&&!modal&&labelNodes.get(id)?.hidden===false?labelRect(a):null;};
const dyes=initDyeUi({state:()=>state,perform:(type,payload)=>perform(type,payload),art,refresh:()=>shop(),wear:async id=>{if(await perform('equip',{id}))equipFeedback(id);},toast,tone:kind=>tone(kind as Parameters<typeof tone>[0]),modal:()=>modal});
const lookShop=initLookShop({world,perform:(type,payload)=>perform(type,payload),openDialog,modal:()=>modal,toast,tone:kind=>tone(kind as Parameters<typeof tone>[0]),endGearTryOn:()=>{if(tryingOn){tryingOn=null;world.tryOnGear=null;}}});
frameListeners.add(dt=>house.frame(dt));frameListeners.add(dt=>challenges.tick(dt));
/**
 * Two screens nobody opens in the first seconds come with the modes (modes.ts, mountModes below): the star flight's view and the craft
 * room's upgrade bench. A tap that comes first waits for them; when they cannot be fetched the player is told and the next tap asks again.
 */
let spaceView:SpaceView|undefined,bench:{open():void}|null=null;
const lateScreens=()=>loadModes().catch(()=>{});
async function openBench(){const under=modal;if(!bench)await lateScreens();if(!bench)toast('Connection interrupted. Please try again.','⚒️');else if(modal===under)bench.open();}
world.onInteract=async(e)=>{
  if(!started||uiBlocked())return;tone();if(house.interact(e))return;if(visiting&&e.kind!=='travel'&&e.kind!=='plot'){toast('Enjoy looking around. Your own garden is waiting at home.','🌷');return;}const env=world.interactEnvironment(e);if(env){if(env.message)toast(env.message);save();updateHud();if(env.openCrafting){craftStation='forge';crafting();}return;}
  if(world.story?.tap(e)||world.land?.(e))return;if(e.kind==='plot')plotDialog(e.index!);else if(e.kind==='sell')market();else if(e.kind==='shop')shop();else if(e.kind==='chest')storage();else if(e.kind==='upgrade')upgrades();else if(e.kind==='cook')cooking();else if(e.kind==='well')wellDialog();else if(e.kind==='craft'){craftStation='craft';crafting();}else if(e.kind==='travel')planets();else if(e.kind==='fish')fish(e);
  else if(e.kind==='pen')penTap();
  else if(e.kind==='decoration')decorMenu.open(String(e.mesh.userData.decorationUid??''));
  else if(e.kind==='cage')crew.tapCage(e);
  else if(e.kind==='friend'&&e.index!==undefined)friendDialog(FRIEND_IDS[e.index]);
  else if(e.kind==='animal'){if(M.readyAnimals(state).some(a=>a.uid===e.animalUid))collectFarm(e.animalUid);else penDialog();}
  else if(e.kind==='home'){if(!await perform('rest'))return;toast('Home, sweet home. Your health is restored.','🏡');}
  else if(e.kind==='dropped')void deathBags.pick(e);
  else if(e.kind==='mine'){const index=e.index;if(index===undefined||!M.mineAvailable(state,state.planet,index)){placeNotices.show('mine-regrowing','This crystal needs a moment to regrow.','💎',true);return;}if(!await perform('claimMine',{index}))return;world.burst(e.x,e.z,'#d9c9f3');toast('A crystal for your crafting collection!','💎');}
  else if(e.kind==='gift'){if(e.index===undefined)return;const outcome=await perform<M.GiftOutcome>('claimGift',{index:e.index!});if(!outcome)return;e.mesh.visible=false;if(outcome.kind==='bomb'){for(const target of world.enemies)if(target.hp>0&&Math.hypot(target.x-e.x,target.z-e.z)<(outcome.radius??4.5))hit(target,Math.round(M.attack(state)*(outcome.damageMultiplier??3)));world.burst(e.x,e.z,'#ffb269',28);checkDefeat();}toast(outcome.label,'🎁');}
};
// Loot lands on the ground (drops.ts) and reaches the bag through the pickup magnet: a line in the pickup list by the backpack (gain-feed.ts).
const drops=createDrops(world,{alive:()=>state.hp>0&&!world.interior,item:id=>Object.hasOwn(M.ITEMS,id)?M.ITEMS[id]:undefined,
  iconUrl:id=>Object.hasOwn(M.ITEMS,id)&&M.ITEMS[id].type==='decor'?decorIcon(id)||null:iconPath(id)?iconUrl(iconPath(id)!):null,
  canAdd:(id,n)=>Number.isSafeInteger((state.bag[id]??0)+n)&&M.canAddItem(state,id,n),onPick:d=>{
    const feedback=(id:string,count:number)=>{gainItem(id,count);tone('coin');}; // the pickup list, or the tracker when it counts (gain-feed.ts)
    if(actionHandler){const meta=networkDrops.get(d.uid);if(!meta)return;networkDrops.delete(d.uid);const collectingState=state,root=world.root;
      void perform<{item:string;count:number}>('claimDrop',{ownerId:meta.drop.ownerId,id:meta.drop.id}).then(result=>{
        if(state!==collectingState||world.root!==root||visiting)return;
        if(result)feedback(result.item,result.count);else if(meta.drop.expiresAt>Date.now())spawnNetworkDrop(meta.drop,meta.actor);
      });
    }else if(change(()=>M.addItem(state,d.item,d.count)))feedback(d.item,d.count);
  },
  onFull:()=>toast('Your backpack is full. Store or sell something first.','🎒'),onRare:(d,name)=>{floating(`${d.rarity==='legendary'?'👑':'✨'} ${name}`,d.x,d.z,'item');tone('rewardMedium');},onExpire:d=>world.burst(d.x,d.z,'#cfd6e6',6)});
// Bags dropped where the explorer fell (death-bags-view.ts): walk up to one, or tap it, to pick it back up.
const deathBags=initDeathBags({world,layer:$('#world-labels'),own:()=>state,active:()=>started&&!visiting&&!modal&&!flight&&!world.interior&&state.hp>0&&world.state===state,perform:(type,payload)=>perform(type,payload),toast,t});
frameListeners.add(dt=>deathBags.update(dt));
const networkDrops=new Map<number,{drop:NetworkDrop;actor:string}>();
function spawnNetworkDrop(drop:NetworkDrop,actor:string){
  if(!drop||!M.ITEMS[drop.item]||drop.expiresAt<=Date.now()||drop.planet!==world.planet||visiting||[...networkDrops.values()].some(v=>v.drop.id===drop.id))return;
  const d=drops.spawn(drop.item,drop.count,drop.x,drop.z,{thrown:!!drop.thrown&&drop.owner===actor});if(!d)return;
  d.vx=d.vz=0;d.life=Math.max(0,(drop.expiresAt-Date.now())/1000);networkDrops.set(d.uid,{drop,actor});
}
function removeNetworkDrop(id:string){for(const [uid,meta]of networkDrops)if(meta.drop.id===id){drops.sim.drops=drops.sim.drops.filter(d=>d.uid!==uid);networkDrops.delete(uid);}}
frameListeners.add(dt=>{for(const [uid,meta]of networkDrops){const d=drops.sim.drops.find(d=>d.uid===uid);if(!d){networkDrops.delete(uid);continue;}d.pickupLocked=meta.drop.owner!==meta.actor&&Date.now()<meta.drop.releaseAt;}drops.update(dt);});
// Drawn on the next frame's render: a one-frame lag is invisible on a 0.5 m gardener.
// The ninja's shadow clones appear on the cast frame: their models and shaders are made while the suit is worn, not on the first cast.
{let warmed=false;frameListeners.add(()=>{if(warmed||!started||state.gear.disguise!=='dz_ninja')return;warmed=true;combatView.prewarm('clone',4,group=>{group.position.copy(world.position);world.scene.add(group);try{world.renderer.compile(world.scene,world.camera);}finally{world.scene.remove(group);}});});}
frameListeners.add(dt=>helperView.update(dt,{state:!flight&&world.planet==='home'?world.state:null,act:started&&!visiting&&world.state===state&&!document.hidden,now:Date.now(),harvest:helperHarvest,plant:helperPlant,held:heldBed()}));
frameListeners.add(dt=>{farmHelperController.sync();farmHelperView.update(dt,{state:!flight&&world.planet==='home'?world.state:null,context:world.root,act:!!farmHelperContext(),pending:farmHelperController.pending,now:Date.now(),position:uid=>world.farmView?.positionOf(uid)??undefined,work:task=>farmHelperController.work(task)});});
function grantDefeat(e:{id:string;xp:number;boss:boolean;type?:string;name?:string;x?:number;z?:number;helper?:boolean;elite?:EliteTag}){
  if(actionHandler)return;
  // In the safe zone nothing that falls far outside it pays you: no EXP, no orbs, no loot (safe-zone.ts).
  if(!defeatPaysPlayer(world.position,{x:e.x??world.position.x,z:e.z??world.position.z},world.planet,!!world.networkRole))return;
  const defeat=()=>e.elite?eliteDefeat(state,e.type??'slime',e.xp,e.elite,Math.random):M.grantDefeat(state,e.type??'slime',e.xp,e.boss,Math.random,false),loot=change(()=>e.helper?asHelper(defeat):defeat()); // an elite's extra loot roll, a split child's EXP only (elite-rewards.ts)// a helper's kill still counts for the timed challenge (progression.ts recordEvent)
  // Experience flies in as cyan orbs; the loot is tossed onto the ground where the creature fell.
  const x=e.x??world.position.x,z=e.z??world.position.z;
  world.fx?.orbs({x,z},Math.min(8,3+Math.floor(e.xp/20)),'#7ff0ff',()=>world.position,()=>tone('coin'));
  gainStat('xp',e.xp); // the EXP bar fills and shows +N (gain-feed.ts)
  // Loot lands on the ground (drops.ts); picking it up adds a line to the pickup list.
  drops.spawnLoot(loot,x,z);
  if(e.boss){if(!world.story?.tells(e.type??''))toast(`${e.name??'Boss'} defeated!`,'👑');tone('victory');}
  // The first-defeat companion is banked straight into the bag (model.ts grantDefeat), never dropped on the ground.
  if(loot.pet)toast(`${t(M.ITEMS[loot.pet].name)} joined you! It waits in your bag.`,M.ITEMS[loot.pet].icon);
}
function hit(e:Enemy,damage:number,stun=0,impact?:CombatHit,remote=false,hazard=false){
  if(e.hp<=0||(visiting&&!remote))return;
  if(impact&&!remote&&!hazard&&!impact.helper)noteComboHit(e,impact);
  if(impact?.blocked&&!remote)world.blockFeedback(e);
  // Vault creatures are fought in this browser, online too (a party member's hit goes to the run's host instead).
  const vault=!!dungeonApi?.owns(e);if(vault&&!dungeonApi!.mayDamage(e,damage,stun))return;
  if(!vault&&!ctfApi?.owns(e)&&!rescueApi?.owns(e)){if(actionHandler)return;if(!remote&&network.hit?.(e.id,damage,stun,impact))return;}// Flag Rush heroes (ctf.ts) too
  const hpBefore=e.hp,broke=world.damageEnemy(e,damage,stun,hazard,impact?.source,impact)==='break';combatHud.noteHit(e);if(!remote&&!hazard)emit('hitLanded',{enemy:e,damage:hpBefore-e.hp,impact});world.hitFeedback(e,e.driver||e.boss?Math.max(e.hp>0?1:0,Math.round(hpBefore-e.hp)):damage,!!impact?.critical,(impact?.knock??0)>=2||(impact?.lift??0)>0,broke);if(!hazard||impact)tone(impact?.helper?'petHit':impact?.critical?'crit':(impact?.knock??0)>=2||(impact?.lift??0)>0?'hitHeavy':'hit',impact&&!remote&&!hazard?world.fx?.feel?.(impact,broke,!e.hp,comboMeter.live?comboMeter.count:0)??0:0); // a hard knock or a launch (the last hit of a chain) is a big hit
  // Earned flinch (creature-weight.ts): a small creature's wind-up is cut short by the last hit of a chain or a critical.
  if(impact&&!hazard&&e.hp>0)world.flinchEnemy(e,{critical:!!impact.critical,big:(impact.knock??0)>=2||(impact.lift??0)>0});
  if(impact?.lift&&e.hp>0)world.knockUpEnemy(e,impact.lift,.75);
  if(impact?.knock&&e.hp>0)world.knockEnemy(e,impact.direction.x,impact.direction.z,impact.knock);
  if(e.hp===0){world.defeatFeedback(e);tone('poof');emit('creatureDefeat',{enemy:e,impact});
    if(vault){dungeonApi!.defeated(e);return;}
    if(e.driver)return;// the Colossus pays out itself (colossus.ts)
    const type=(e as Enemy&{type?:string}).type??'slime';if(network.onHostKill)network.onHostKill(e.id,e.xp,e.boss,type);else grantDefeat({...e,type,helper:!!impact?.helper});}
}
/** Devour finishes a weakened ordinary creature even through a defensive shell. */
function executeEnemy(enemy:Enemy,healFraction:number){
  if(actionHandler||visiting||enemy.boss||enemy.hp<=0||enemy.hp/enemy.maxHp>=.4||Math.hypot(enemy.x-world.position.x,enemy.z-world.position.z)>3.2+enemy.radius)return;
  hit(enemy,enemy.hp+1,0,undefined,false,true);
  if(enemy.hp<=0)change(()=>{state.hp=Math.min(M.maxHp(state),state.hp+M.maxHp(state)*Math.max(0,Math.min(.25,healFraction)));});
}
/** Ground slam impact, after the reference: flying dirt, two shockwaves and a heavy shake. */
function slamImpact(){
  const fx=world.fx;if(!fx)return;const at=world.position;
  fx.shake(.32); // the crater look (skill-visuals.ts) draws the one shockwave ring
  fx.burst(at,{n:12,color:['#b98a5e','#8b5a36','#d9b58a'],speed:6,up:6,size:.14,life:.8,y:.2});fx.burst(at,{n:6,color:'#ffffff',glow:true,speed:7,up:3,size:.1,life:.4});
  tone('crit');vibrate(80);
}
/** Standing still near a creature, the explorer fights it automatically, as in the reference. */
function autoAttack(kind:string){
  if(!started||uiBlocked()||visiting||fishGame||placement||kind==='rod'||questWalk.holds()||world.selected||world.destination||world.route.length||world.moving||world.keys.size||combat.locksMovement||combatTimers.attackCooldown>0)return;
  const reach=kind==='gun'?6:2.4,p=world.position;
  let best:Enemy|null=null,bestDistance=Infinity;
  for(const e of world.enemies){if(e.hp<=0||!e.mesh.visible)continue;const d=Math.hypot(e.x-p.x,e.z-p.z)-e.radius;if(d<reach&&d<bestDistance){best=e;bestDistance=d;}}
  if(best)world.select(best);
}
/** The new item appears on the explorer with a sparkle, a name tag and a chime. */
function equipFeedback(id:string){
  world.refreshPlayer();world.fx?.burst(world.position,{n:16,color:['#ffe66d','#ffffff'],glow:true,speed:3,up:6});
  floating(`${t(M.ITEMS[id].name)} ↑`,world.position.x,world.position.z,'item big');tone('equip');
  if(id==='harpoon')toast('Harpoon ready. Tap pond fish or select a forest bird.','🔱');
}
/** Eating from the bag or the HUD button: one path, with "+N ❤️" over the explorer like the reference's useItem. */
async function eatFood(id:M.ItemId){
  // Healing food at full health does nothing (model.ts eat refuses it): say so here, for the bag's Use button as for quick-eat.
  const item=M.ITEMS[id];if(item&&!item.buff&&state.hp>=M.maxHp(state)){toast('Your health is already full.','❤️');return false;}
  const before=state.hp,ok=await perform<boolean>('eat',{id});
  if(ok){const healed=Math.round(state.hp-before);if(healed>0)floating(`+${healed} ❤️`,world.position.x,world.position.z,'item');tone('pop');}
  return !!ok;
}
const QUICK_EAT_KEY='zoo-garden-quick-eat';
let quickEatChoice:FoodChoice=(()=>{try{return (localStorage.getItem(QUICK_EAT_KEY)||'auto') as FoodChoice;}catch{return 'auto';}})(),quickEatShown='';
/** The quick-eat button: tap eats the best fit (or the picked food); greyed out but still tappable when it cannot help. */
async function quickEat(){
  if(!started)return;const view=quickEatView(state,quickEatChoice);
  if(view.reason){toast(view.reason==='none'?'No food in your backpack. Harvest crops, fish or cook a meal.':'Your health is already full.',view.reason==='none'?'🎒':'❤️');return;}
  await eatFood(view.id!);
}
function updateQuickEat(){
  const view=quickEatView(state,quickEatChoice),eatTip=controls.label('eat')==='H'?'Eat · H':t('Eat · {key}',{key:controls.label('eat')}),key=`${view.id}|${view.count}|${view.idle}|${quickEatChoice}|${getLanguage()}|${eatTip}`;if(key===quickEatShown)return;quickEatShown=key;
  const button=$('#quick-eat'),name=view.id?t(M.ITEMS[view.id].name):'';button.classList.toggle('idle',view.idle);button.classList.toggle('picked',quickEatChoice!=='auto');
  $('#quick-eat-icon').innerHTML=view.id?art(view.id,M.ITEMS[view.id].icon):'🍽️';$('#quick-eat-count').textContent=String(view.count);
  button.setAttribute('aria-label',view.id?`${t('Eat')} ${name} · +${M.ITEMS[view.id].heal} HP · ×${view.count}`:t('Eat'));button.title=view.id?`${t(eatTip)} · ${name}`:t(eatTip);
}
/** Long-press or the chevron: pick a food to always use, or Auto (smallest heal that covers the missing health). */
function quickEatMenu(open:boolean){
  const menu=$('#quick-eat-menu');if(!open&&menu.hidden)return;menu.hidden=!open;$('.quick-eat-pick').setAttribute('aria-expanded',String(open));if(!open)return;
  const row=(id:string,label:string,icon:string,extra='')=>`<button data-action="quick-eat-choose" data-item="${id}" aria-pressed="${quickEatChoice===id}"><span>${icon}</span><small>${esc(label)}</small>${extra}</button>`;
  menu.innerHTML=localizeHtml(row('auto',t('Auto'),'✨')+healingFoods(state).map(id=>row(id,t(M.ITEMS[id].name),art(id,M.ITEMS[id].icon),`<b>+${M.ITEMS[id].heal! >999?'∞':M.ITEMS[id].heal} · ×${state.bag[id]}</b>`)).join(''));
}
mountLongPress($('#quick-eat'),()=>quickEatMenu(true),()=>started&&!document.hidden&&!uiBlocked());
let tryingOn:M.ItemId|null=null;
/**
 * Try-on: the explorer wears the item at once (World.tryOnGear, never saved or sent online) while the menu
 * steps aside so the avatar stays in view; tapping again, another action or closing the menu reverts it.
 */
function tryOn(id:M.ItemId){
  if(tryingOn===id){endTryOn();}else{tryingOn=id;world.tryOnGear=previewGear(state.gear,id);world.refreshPlayer();$('#dialog-layer').classList.add('trying-on');world.fx?.burst(world.position,{n:10,color:['#ffe66d','#ffffff'],glow:true,speed:2.5,up:5});}
  if(modal==='shop')shop();else if(modal==='bag')inventory();
}
function endTryOn(){if(!tryingOn&&!world.tryOnGear&&!world.tryOnLook)return;tryingOn=null;world.tryOnGear=null;world.tryOnLook=null;$('#dialog-layer').classList.remove('trying-on');world.refreshPlayer();}
// ---- Jumping and air combat (jump-rules.ts). The jump is a height on world.jump; the rules below turn presses into
// jumps, air swings and dives, count the combo and settle dodges. Online only the height and the dodge are used: creature
// damage stays the server's, so the air bonuses, the combo ramp and the sure criticals are solo rules.
const jumpInput=new JumpInput(),comboMeter=new ComboMeter(),jumpPointers=new Set<number>();
/** Which step of the chain the hit being dealt belongs to (the dive strike sets 'dive'); seconds the perfect dodge's sure critical lasts; when the last dodge was shown. */
let comboKind:ComboHit|null=null,sureLeft=0,dodgeShown=-1;
/** The last jump came from a finger: touch play has wider timing (perfect dodge 0.4 s, combo timer 2 s) and aim help for the dive. */
let touchFight=false;
/** The touch slide (the Jump pad, then the same finger onto a skill toe or the attack toe), a late press waiting for the landing, and the HUD's air look. */
const slideCombo=new SlideCombo();let pendingPress:{kind:'attack'}|{kind:'skill';index:number}|null=null,pendingLeft=0,airLook='';
/** The fight button under a screen point: 'attack', 'skill0' to 'skill3', or null (the Jump pad itself and everything else). */
function fightButtonAt(x:number,y:number){const b=(document.elementFromPoint(x,y) as HTMLElement|null)?.closest<HTMLElement>('#hud .skills button');return !b?null:b.dataset.action==='attack'?'attack':b.dataset.action==='skill'?'skill'+b.dataset.index:null;}
function fireSlide(move:string|null){if(!move)return;if(move==='attack')basicAttack();else skill(Number(move.slice(5)));}
/** A press too late in the fall: it becomes the ground move on landing. */
function bufferPress(press:NonNullable<typeof pendingPress>){pendingPress=press;pendingLeft=AIR_WINDOW.buffer;}
/** The kept press, once the explorer stands and its hands are free: a plunge that lands as a charge is let finish first, so the press is not lost in it. */
function firePending(){const p=pendingPress;if(!p||pendingLeft<=0||world.jump.airborne||combat.locksMovement)return;pendingPress=null;if(p.kind==='attack')basicAttack();else skill(p.index);}
/** The height and jumps a strike counts as coming from while it lands (a dive, a Root Quake cast in the air); null = where the explorer is now. */
let strikeFrom:{height:number;jumps:number}|null=null,skyQuake:{height:number;jumps:number}|null=null;
// Bosses block low hits (jump-rules.ts BLOCK; solo: online the server deals the damage): hits from the ground or a single jump keep a share, hits from double-jump height get through.
combat.edge.scale=target=>{const e=target as Enemy;if(!airOn()||!BOSS_BLOCK_ON||!(e.boss||e.definition?.titan)||e.driver)return 1;const from=strikeFrom??world.jump;return hitShare(blockShare(e.type,M.PLANETS[world.planet]?.level??0),from.height,from.jumps);};
/**
 * Applies the switch (and online play, where it is off): the world's ground-attack rules, the Jump pad and the combo chip
 * (made on first use; the page's own markup is the one from before jumping), the page class the paw's layout hangs on,
 * and the hint under the screen. Called every step; it does its work only when the answer changes.
 */
let airApplied:boolean|null=null,airLanguage='';
function syncAirCombat(){
  const on=airOn(),language=getLanguage();if(on===airApplied&&language===airLanguage)return;airApplied=on;airLanguage=language;
  world.jumpRules=on;combat.edge.moves=on;combat.edge.chain=on;skillTips.clear();document.body.classList.toggle('air-combat',on);
  if(on&&!document.querySelector('#hud .jump-pad')){
    $('#hud .skills').insertAdjacentHTML('beforeend',`<button class="jump-pad" data-action="jump">${hudIcon('jump')}</button>`);
    $('#hud .attack-pad').insertAdjacentHTML('beforeend',ATTACK_CHARGE_HTML);$('#context-prompt').insertAdjacentHTML('beforebegin',COUNTER_HTML);
    counterView=new ComboCounterView($('#combo-counter'));attackCharge=new AttackCharge($('#hud .attack-pad'));
  }
  const pad=document.querySelector<HTMLElement>('#hud .jump-pad');if(pad){pad.hidden=!on;pad.setAttribute('aria-label',t('Jump'));pad.title=t('Jump');}
  // Desktop shows both as tray buttons with their key and name (hud-ours.css reads these attributes).
  const mine=Object.keys(controls.custom()).length>0;if(pad){pad.dataset.key=mine?controls.label('jump'):spaceKey==='jump'?'Space':'Shift';pad.dataset.label=t('Jump');}const hit=document.querySelector<HTMLElement>('#hud .attack-pad');if(hit){hit.dataset.key=mine?(spaceKey==='jump'?`${controls.label('interact')} / ${controls.label('attack')}`:controls.label('attack')):spaceKey==='jump'?'F / N':'Space / N';hit.dataset.label=t('Attack');}
  const hint=document.querySelector('#hud .control-hint kbd:last-of-type')?.nextSibling;if(hint)hint.textContent=' '+t(on&&spaceKey==='jump'?'jump':'attack');
  if(!on){world.jump.cancel();jumpInput.clear();slideCombo.cancel();pendingPress=null;plungeCast=null;world.airCarry=0;world.castAirT=0;comboMeter.reset();sureLeft=0;combat.edge.sure=false;combat.edge.bonus=1;combat.edge.launch=0;clearPower();attackHold.clear();attackPointers.clear();worldHold=null;showCombo();syncPower();const cluster=$('#hud .skills');cluster.classList.remove('air','dive','toes-4');airLook='';}
}
function jumpBlock(){
  if(!airOn())return 'idle' as const;
  const layout=world.environment?.layout,flying=world.playerFlying||!!M.activeStats(state).flying;
  return canJump({playing:started&&!document.hidden,down:state.hp<=0,menu:uiBlocked(),cutscene:!!shipSequence?.busy||arriving,starship:!!flight||world.boarded,indoors:!!world.interior,fishing:!!fishGame||world.fishing!=='idle',placing:!!placement,
    stunned:!!colossus?.locked||(!!ctfApi?.active&&!ctfApi.canAct),thrown:(world.playerLift??0)>0,swimming:!!layout&&inWater(layout,world.position)&&!flying||swim.blocksActions(),flying:world.playerFlying,riding:!!world.environment?.airborne||!!world.environment?.riding,casting:combat.locksMovement});
}
/** One jump, if the explorer may: from the ground, or the next of the three in the air. */
function tryJump(){
  if(jumpBlock())return false;
  const n=world.jump.jump();if(!n)return false;
  jumpInput.done();world.jumpFeedback(n);tone(n===1?'jump':'flip');if(n===1)keysGuide.used();
  return true;
}
/** Starts the dive: straight down, to strike where the explorer lands. */
function startDive(){if(!world.jump.dive())return false;
  // Touch aim help: drift toward the nearest creature in reach (through world.move, so obstacles block as ever).
  if(touchFight){const t=combat.nearest(AIR.homingRange),p=world.position;if(t){const d=Math.hypot(t.x-p.x,t.z-p.z),go=Math.min(AIR.homing,Math.max(0,d-t.radius-.6));if(go>0&&d>0){const n=Math.ceil(go/.2);for(let i=0;i<n;i++)world.move((t.x-p.x)/d*go/n,(t.z-p.z)/d*go/n);}world.facing=Math.atan2(t.x-p.x,t.z-p.z);}}combatTimers.attackCooldown=Math.max(combatTimers.attackCooldown,.15);world.diveFeedback();tone('swing');return true;}
/**
 * The dive's strike with the weapon in hand (air-cast.ts diveStrikeFor): a blade chops down and reaches as far as it does
 * on the ground, a gun lands as a point-blank blast in its shot's colour, paws pound. The damage rules are the dive's own.
 */
function diveStrike(multiplier:number,landing:Landing){
  const weapon=M.weaponStats(state),strike=diveStrikeFor(weapon,weapon.kind==='gun'?(weapon.shot==='volt'?'#bfefff':shotColor(weapon.shot??'pea')):undefined);
  const hits=combat.dive(multiplier,strike.radius,DIVE.stun,DIVE.knock,target=>diveCritical(landing.jumps,landing.from,target),diveCap,strike.color).length;
  world.playerAttack(strike.swing,strike.swing==='gun'?strike.color:undefined,2,true,{pound:strike.swing==='fist'}); // a blade chops down (the third cut); paws pound with both fists and the biggest wind
  if(strike.swing==='sword')world.fx?.slash(world.position,world.facing,strike.radius,strike.color,{...HIT_AREA_ARC,arc:4.4});
  else if(strike.swing==='gun')world.fx?.flash({x:world.position.x,y:world.position.y+.5,z:world.position.z},strike.color,1.6,.1);
  return hits;
}
/**
 * A ground skill of a disguise pressed in the air (air-cast.ts 'plunge'): the drop is under way, the skill is cast where
 * the explorer lands. `drift`: the meteor dive still leaps ahead while it falls (m/s, seconds left).
 */
let plungeCast:{disguise:string;index:number;height:number;jumps:number;drift?:{x:number;z:number;left:number}}|null=null;
const moveExplorer=(x:number,z:number)=>{const steps=Math.max(1,Math.ceil(Math.hypot(x,z)/.2));for(let i=0;i<steps;i++)world.move(x/steps,z/steps);};
/** One disguise skill is cast: its cooldown, its name over the explorer, its sound. `air`: how a cast from a jump differs (combat.ts DisguiseAir). */
function castDisguise(disguise:string,index:number,air?:DisguiseAir){
  const from={x:world.position.x,z:world.position.z},drawn:CombatEffect[]=[];let cast=false;
  castEffects=drawn;try{cast=combat.disguise(disguise,index,air);}finally{castEffects=null;}
  if(!cast)return false;
  // The body's move and the wind of a skill that swings, stabs, sweeps, spins, slams or dashes (skill-wind.ts): looks only.
  world.skillWind(DISGUISE_KITS[disguise][index],from,drawn,!!air?.landed);
  const skills=skillList(),time=M.skillCooldown(state,index,skills[index].cd,true)/Math.max(.2,1+M.activeStats(state).haste);skillDurations[index]=time;cooldowns[index]=time;
  world.fx?.text({x:world.position.x,y:SKILL_NAME_RISE+(world.jump?.height??0),z:world.position.z},t(skills[index].name),`skillname s${index}`);
  if(!actionHandler)change(()=>recordEvent(state,'skill'));
  if((disguise==='dz_knight'&&index===1)||(disguise==='dz_vietnam'&&index===1))world.fx?.burst(world.position,{n:10,color:'#f3e2bd',size:.14,speed:3,up:2,y:.1});
  tone(skillSound(index,disguise,M.weaponStats(state).special));emitAction({kind:'skill',index,special:disguise});
  return true;
}
/** A disguise skill pressed in the air window, by its class (air-cast.ts AIR_CAST). */
function airDisguise(disguise:string,index:number,rule:AirCastRule){
  const jump=world.jump,h=jump.height;
  if(rule.cls==='plunge'){
    // The drop first (the dive's own speed); world.onLanded casts the skill on the ground, stronger from higher.
    plungeCast={disguise,index,height:h,jumps:jump.jumps};
    if(rule.how==='leap'){const a=combat.aim(),time=Math.max(.05,h/JUMP.diveSpeed);plungeCast.drift={x:Math.sin(a)*DZ.dive.ahead/time,z:Math.cos(a)*DZ.dive.ahead/time,left:time};}
    if(!jump.dive()){jump.diving=true;jump.diveFrom=h;jump.velocity=-JUMP.diveSpeed;}
    world.diveFeedback();tone('swing');return true;
  }
  if(rule.cls==='move'){
    // A flight ends the jump and carries its height into the flight, so the explorer neither pops up nor drops.
    if(rule.how==='flight'){if(!castDisguise(disguise,index,{}))return false;if((combat.statuses.flight??0)>0){world.airCarry=flightCarry(h);jump.cancel();}return true;}
    // A blink that lands: the jump ends where the explorer arrives, behind its target, with a little dust.
    if(rule.how==='land')return castDisguise(disguise,index,{arrive:()=>{jump.cancel();world.landT=.2;world.landFeedback({dive:false,from:0,jumps:1,peak:0});}});
    if(!castDisguise(disguise,index,{}))return false;
    // A blink arrives at the same height and hangs a moment; a glide holds its height for the dash, then falls.
    if(rule.how==='blink'){jump.hold(AIR_CASTING.blinkHang);world.castAirT=AIR_CASTING.pose;}else jump.hold(combat.dashLeft+AIR_CASTING.glideAfter);
    return true;
  }
  // Cast where the explorer is: a short hang in a casting pose, and a small ring at the height it began at.
  if(!castDisguise(disguise,index,{grounded:rule.at!=='body'}))return false;
  jump.stall(AIR_CASTING.hang);world.castAirT=AIR_CASTING.pose;
  world.fx?.ring(world.position,{color:'#ffffff',from:.25,to:1,life:.24,y:world.position.y+h+.9,thick:.14,opacity:.85});
  return true;
}
/** The landing: dust and a thud; a dive strikes (solo: the dive rules; online: a plain basic hit, the server's), and a Root Quake cast in the air lands its shockwave. */
world.onLanded=(landing:Landing)=>{
  queueMicrotask(firePending); // a late press: its ground move, now
  world.landFeedback(landing);tone(landing.dive?'boom':'land');if(landing.dive)vibrate(40);
  if(powerDive){const level=powerDive;powerDive=0;if(started&&!visiting&&state.hp>0&&airOn())releasePower(level,true);return;} // the power strike pressed in the air: its dive version lands here, in place of the dive strike
  if(plungeCast){
    // A disguise's ground skill pressed in the air: cast here, on the ground, with the height bonus (air-cast.ts). No dive strike on top; each hit obeys the dive's cap.
    const cast=plungeCast;plungeCast=null;if(cast.drift&&cast.drift.left>0)moveExplorer(cast.drift.x*cast.drift.left,cast.drift.z*cast.drift.left);
    if(started&&!visiting&&state.hp>0&&airOn()&&state.gear.disguise===cast.disguise&&cooldowns[cast.index]<=0){prepareCombatWeapon();if(castDisguise(cast.disguise,cast.index,{power:airCastBonus(cast.height),cap:diveCap,landed:true})){world.fx?.shake(.12+.04*landing.jumps);if(pendingPress)pendingLeft=Math.max(pendingLeft,combat.dashLeft+.25);}}
    return;
  }
  if(combat.plunging&&combat.edge.moves){
    // The heavy dive (Quake in the air): the Quake's ring where the explorer lands, then the dive strike on top of it. Together they may end a chain.
    prepareCombatWeapon();const finisher=comboMeter.finisherReady;skyFactor=finisher?COMBO.finisher:1;strikeFrom=skyQuake??{height:landing.from,jumps:landing.jumps};let hits=0;
    try{comboKind='launcher';combat.land();comboKind='dive';if(landing.from>=DIVE.minHeight)hits=diveStrike(diveMultiplier(landing.from)*skyFactor,landing);}finally{comboKind=null;strikeFrom=null;skyQuake=null;skyFactor=1;}
    slamImpact();world.fx?.shake(.16+.05*landing.jumps);if(hits&&finisher){world.fx?.text({x:world.position.x,y:1.2,z:world.position.z},t('FINISHER!'),'crit big');tone('crit');}return;
  }
  if(combat.plunging){strikeFrom=skyQuake;try{combat.land();}finally{strikeFrom=null;skyQuake=null;}slamImpact();return;}
  if(!landing.dive||!started||visiting||state.hp<=0)return;
  prepareCombatWeapon();
  if(actionHandler&&!dungeonApi?.active){if(combat.basic()){emitAction({kind:'basic'});world.playerAttack(M.weaponStats(state).kind);}return;}
  const finisher=comboMeter.finisherReady;comboKind='dive';strikeFrom={height:landing.from,jumps:landing.jumps};
  let hits=0;try{hits=diveStrike(diveMultiplier(landing.from)*(finisher?COMBO.finisher:1),landing);}finally{comboKind=null;strikeFrom=null;}
  combatTimers.attackCooldown=Math.max(combatTimers.attackCooldown,.25);world.fx?.shake(.16+.05*landing.jumps);
  if(hits&&finisher){world.fx?.text({x:world.position.x,y:1.2,z:world.position.z},t('FINISHER!'),'crit big');tone('crit');}
};
/** A hit of the explorer's own landed: the chain grows, the counter follows, the power strike charges, and an air hit keeps a launched creature up. */
function noteComboHit(e:Enemy,impact:CombatHit){
  if(!airOn())return;
  // The power strike's charge (power-rules.ts): every own hit on a creature fills it, except the strike's own.
  if(!combat.striking){const level=powerCharge.hit();if(level){tone('powerReady');vibrate(25);world.fx?.text({x:world.position.x,y:world.position.y+world.jump.height,z:world.position.z},t(level>1?'POWER ×2!':'POWER READY!'),'xp lane');}}
  const kind:ComboHit=comboKind??(world.jump.airborne?'air':impact.lift>0?'launcher':'ground'),first=kind==='launcher'&&!comboMeter.launched;
  if(kind==='air'&&!actionHandler&&!e.boss&&(e.lift??0)>.05&&e.hp>0)world.knockUpEnemy(e,AIR.juggle,.5);
  if(!comboMeter.live)chainDamage=0;chainDamage+=Math.max(0,impact.amount);
  if(!comboMeter.hit(kind))return;
  chainCount=comboMeter.count;
  // The untouched streak (five-rules.ts): every counted hit of the explorer's own since it was last hurt; its milestones are called out.
  {const mile=streak.hit();if(mile){const text=t('UNTOUCHED ×{n}!',{n:mile});world.fx?.text({x:world.position.x,y:world.position.y+world.jump.height+1.7,z:world.position.z},text,'xp');noteChain(text);tone('ready');}}
  if(first&&comboMeter.count>1){world.fx?.text({x:e.x,y:e.mesh.position.y+.6,z:e.z},t('LAUNCH!'),'xp');noteChain(t('LAUNCH!'));}
  if(comboMeter.finished){noteChain(t('FINISHER!'));world.fx?.punch();}
  showCombo();
}
// ---- The hit counter (combo-counter.ts) and the power strike (power-rules.ts, power-fx.ts, power-hud.ts).
const powerCharge=new PowerCharge(),powerFx=new PowerFx(),streak=new UntouchedStreak(),attackHold=new AttackHold(),attackPointers=new Set<number>();let counterView:ComboCounterView|null=null,attackCharge:AttackCharge|null=null;
/** The mouse pointer held on a creature (a hold there may unleash the power strike), or null. */
let worldHold:number|null=null,holdGather=false;
/** The chain's damage and count so far (the meter forgets its count the moment the chain lapses); the big moment named under the number; the ended chain's sum while it shows; whether a chain was running last step. */
let chainDamage=0,chainCount=0,chainNote='',chainNoteLeft=0,chainSum:{text:string;best:boolean;count:number;left:number}|null=null,chainLive=false;
/** The power strike between the press and the blow; the level of one pressed in the air, waiting for the landing. */
let powerWind:{left:number;level:number}|null=null,powerDive=0,counterBoxes:Box[]|null=null,counterBoxesAt=0;
function noteChain(text:string){chainNote=text;chainNoteLeft=COUNTER.note;}
/** Where the counter goes (combo-counter.ts placeCounter): beside the explorer, away from the creature being fought, clear of every HUD piece. Called when a chain starts and when its count changes; the HUD's boxes are read then, at most twice a second, never per frame. */
function counterPlace(keep:Placement|null):Placement{
  const W=viewWidth(),H=viewHeight(),p=world.position,now=performance.now();if(!counterBoxes||now-counterBoxesAt>500){counterBoxes=readHudBoxes(document);counterBoxesAt=now;}const blocked=counterBoxes;
  const feet=world.screen(p.x,p.y+world.jump.height,p.z),head=world.screen(p.x,p.y+world.jump.height+1.9,p.z),tall=Math.max(40,Math.abs(feet.y-head.y)),hero={l:feet.x-tall*.38,r:feet.x+tall*.38,t:Math.min(head.y,feet.y),b:Math.max(head.y,feet.y)};
  const e=world.currentTarget();let target:Box|null=null;
  if(e){const ppm=tall/1.9,c=world.screen(e.x,e.mesh.position.y,e.z),half=Math.max(.5,e.radius)*ppm,up=Math.max(1.6,e.radius*2.4)*ppm;target={l:c.x-half,r:c.x+half,t:c.y-up,b:c.y+half*.3};}
  return placeCounter({W,H},hero,target,blocked,keep);
}
/** The counter: the untouched streak, the bonus it gives, the charge ring and a big moment's name while a chain runs; the chain's sum for a moment when it ends. Written only when it changes. */
function showCombo(){
  const view=counterView;if(!view)return;
  const v=comboMeter.view(),p=powerCharge.view();let s:CounterState|null=null;
  if(airOn()&&v.live&&v.count>=COUNTER.from)s={count:streak.count||v.count,bonus:actionHandler?0:streak.percent,live:true,charge:p.progress,level:p.level,note:chainNoteLeft>0?chainNote:'',summary:'',best:false};
  else if(airOn()&&chainSum)s={count:chainSum.count,bonus:0,live:false,charge:p.progress,level:p.level,note:'',summary:chainSum.text,best:chainSum.best};
  view.show(s,t('HITS'),counterPlace);
}
/** Every step of a fight: the chain's end is summed up (and may be a new best, kept in the save's progression totals), the note and the sum time out, the charge waits and lapses. */
function stepCounter(dt:number){
  const live=comboMeter.live;
  if(live&&!chainLive)chainSum=null;
  if(!live&&chainLive){
    const count=chainCount;chainCount=0;chainNoteLeft=0;
    if(count>=COUNTER.summaryFrom){const best=recordBest(state.progression.totals,count,chainDamage),sum=summaryText(t('{count} hits · {damage}'),count,chainDamage);chainSum={text:best?t('New best!')+'\n'+sum:sum,best,count,left:COUNTER.summary};if(best){tone('success');save();}}
  }
  chainLive=live;
  if(chainNoteLeft>0)chainNoteLeft-=dt;
  if(chainSum&&(chainSum.left-=dt)<=0)chainSum=null;
  if(state.hp<=0&&(powerCharge.hits||powerWind||powerDive||streak.count))clearPower(); // knocked out: the charge and the streak are lost
  powerCharge.step(dt);streak.step(dt);
  if(powerWind&&(powerWind.left-=dt)<=0){const level=powerWind.level;powerWind=null;if(state.hp>0)releasePower(level,false);}
  if(powerDive&&!world.jump.airborne){const level=powerDive;powerDive=0;releasePower(level,false);} // the jump ended without a landing (a cut-scene, a throw)
  if(powerFx.busy&&world.fx)powerFx.update(world.fx,dt);
  if(counterView&&(counterView.visible||live||chainSum))showCombo();
  syncPower();
}
function clearPower(){powerCharge.clear();streak.clear();powerWind=null;powerDive=0;powerFx.clear();chainSum=null;chainNoteLeft=0;chainLive=false;chainDamage=0;chainCount=0;}
/** The Attack pad wears the charge (power-hud.ts): a ring that fills, a glow when the strike is ready, a quick fill while it is held. The first time a charge is ready, one line says what to do. */
function syncPower(){
  if(!attackCharge)return;
  const shown=airOn()&&started&&!visiting&&state.hp>0;
  if(!attackCharge.sync(powerCharge.view(),shown,attackHold.held&&powerReady(),t('Attack: hold to unleash the power strike'),t('Basic attack')))return;
  const store=(()=>{try{return localStorage;}catch{return null;}})();
  if(!hintSeen(store)){markHint(store);toast('Power strike ready! Hold Attack to unleash it.','💥');}
}
/** A power strike is charged and none is under way. */
function powerReady(){return airOn()&&powerCharge.level>0&&!powerWind&&!powerDive;}
/** The creature being fought stands in the area the strike would cover (a mouse held on it waits for that). */
function powerInReach(){
  const e=world.currentTarget();if(!e||e.hp<=0)return false;
  const p=world.position,shape=powerShape(M.weaponStats(state).kind,world.jump.airborne);
  return powerReach(shape,powerCharge.level,p,Math.atan2(e.x-p.x,e.z-p.z),e)>=0;
}
/** The Attack button, key or pad went down: it attacks at once, and with jumping on the hold begins (five-rules.ts AttackHold). */
function attackDown(source:string){if(airOn())attackHold.down(source);basicAttack();}
/**
 * A held Attack (button, key, or the mouse on a creature): it keeps attacking at the weapon's pace, and with a strike
 * charged it fills for HOLD.time seconds and then unleashes it. Releasing, or sliding off the button, ends it.
 */
function stepHold(dt:number,active:boolean){
  if(!attackHold.held)return;
  if(!active||state.hp<=0||visiting){attackHold.clear();attackPointers.clear();worldHold=null;return;}
  const mouse=attackHold.only('world'),does=attackHold.step(dt,powerReady()&&(!mouse||powerInReach()));
  // The hold is the strike's wind-up: light gathers on the explorer for as long as the pad fills.
  if(does!=='fill')holdGather=false;else if(!holdGather){holdGather=true;const p=world.position;if(world.fx)powerWindup(world.fx,{x:p.x,y:p.y+world.jump.height,z:p.z},powerColor(M.weaponStats(state)),powerCharge.level,HOLD.time);}
  if(does==='power'){if(powerStrike())attackHold.spent();}
  else if(does==='repeat'&&!mouse&&combatTimers.attackCooldown<=0)basicAttack(); // the mouse on a creature already attacks it over and over (world.onAttackEnemy)
}
/** The colour of the strike: the weapon's own (a gun's shot colour), else warm gold. */
function powerColor(weapon:ReturnType<typeof M.weaponStats>){return weapon.kind==='gun'?(weapon.shot==='volt'?'#bfefff':shotColor(weapon.shot??'pea')):weapon.fx??'#ffd45a';}
/**
 * The power strike, unleashed by holding Attack (stepHold): spends the charge and returns true when it went off. On the ground the explorer turns to the creature being fought,
 * gathers light for POWER.windup seconds and lets go; in the air it dives and the strike lands as a ring (the bigger dive version).
 */
function powerStrike(){
  if(!airOn()||!started||uiBlocked()||visiting||state.hp<=0||powerWind||powerDive)return false;
  if(ctfApi?.active&&!ctfApi.canAct)return false;
  if(!powerCharge.level||combat.locksMovement||combat.busy||fishGame||world.fishing!=='idle')return false;
  prepareCombatWeapon();const weapon=M.weaponStats(state);if(weapon.kind==='rod')return false;
  const level=powerCharge.use(),color=powerColor(weapon),p=world.position,fx=world.fx;tone('cast');
  if(world.jump.airborne){powerDive=level;if(!world.jump.diving)startDive();if(fx)powerWindup(fx,{x:p.x,y:p.y+world.jump.height,z:p.z},color,level);syncPower();return true;}
  const shape=powerShape(weapon.kind),area=powerArea(shape,level),target=world.currentTarget()??combat.nearest(Math.max(area.length,area.radius));
  if(target&&target.hp>0)world.facing=Math.atan2(target.x-p.x,target.z-p.z);
  powerWind={left:POWER.windup,level};combatTimers.attackCooldown=Math.max(combatTimers.attackCooldown,POWER.windup+POWER.recovery);
  if(fx)powerWindup(fx,p,color,level);syncPower();
  return true;
}
/** The blow itself: the damage (combat.ts powerStrike), the swing, the look (power-fx.ts), the hit-stop, the shake and the sound. */
function releasePower(level:number,air:boolean){
  if(swim.blocksActions())return; // no power strike while swimming
  const weapon=M.weaponStats(state),kind=weapon.kind==='sword'?'sword':weapon.kind==='gun'?'gun':'fist',shape=powerShape(weapon.kind,air),area=powerArea(shape,level),color=powerColor(weapon),p=world.position,fx=world.fx;
  combat.powerStrike(shape,level,powerCap); // its own blow: the weapon's special has the crown button (skill slot 3)
  world.playerAttack(kind,kind==='gun'?color:undefined,2,true,{pound:air&&kind==='fist'});
  // A blade's own trail burns brighter for the swing (the trail's colour is the world's; put back unless the weapon changed meanwhile).
  if(kind==='sword'){const w=world as unknown as {trailTint:[number,number,number]},was=w.trailTint,hot:[number,number,number]=[Math.min(1,was[0]*.4+.75),Math.min(1,was[1]*.4+.75),Math.min(1,was[2]*.4+.75)];w.trailTint=hot;setTimeout(()=>{if(w.trailTint===hot)w.trailTint=was;},450);}
  if(shape==='beam')combatView.effect({x:p.x,z:p.z,kind:'beam',radius:area.length,width:area.half*2,color:brighter(color),facing:world.facing,duration:.3});
  if(fx){powerFx.play(fx,shape,level,{x:p.x,y:p.y,z:p.z},world.facing,color);fx.freeze(shape==='wave'?POWER.stop*.5:POWER.stop);fx.shake(level>1?.42:.32);fx.text({x:p.x,y:p.y+1.4,z:p.z},t(level>1?'POWER STRIKE ×2!':'POWER STRIKE!'),'crit big');}
  pondSplash.power(shape,level,p,world.facing); // a pond in the strike's area bursts (pond-splash.ts)
  breakables.power(target=>powerReach(shape,level,p,world.facing,target)>=0,p,Math.max(area.length,area.radius)); // and breakable scenery takes the blow (breakables.ts)
  tone('power');vibrate(60);noteChain(t('POWER!'));emitAction({kind:'basic'});
}
/** A ground attack passed under the explorer. A perfect one (solo) holds the moment (a hit-stop) and makes the next hit a sure critical. */
function dodged(perfect:boolean){
  const now=world.time,at={x:world.position.x,y:world.jump.height*.5,z:world.position.z};
  if(perfect&&!actionHandler){
    sureLeft=DODGE.sure;combat.edge.sure=true;world.fx?.freeze(DODGE.slow);world.fx?.flash({x:at.x,y:world.position.y+world.jump.height+1,z:at.z},'#fff3a8',2.4,.2);
    world.fx?.ring(world.position,{color:'#fff3a8',from:.4,to:2.6,life:.3,thick:.14});world.fx?.text(at,t('PERFECT DODGE!'),'crit big');tone('ready');vibrate(30);dodgeShown=now;return;
  }
  if(now-dodgeShown<.4)return;dodgeShown=now;world.fx?.text(at,t('DODGE'),'xp');
}
/** Every step: the jump key, a held Attack, the chain's clock, the untouched streak's bonus and the perfect dodge's sure critical (solo). */
function stepFight(dt:number,active:boolean,combatActive:boolean){
  if(pressBuffer.step(dt,combatActive&&combatTimers.attackCooldown<=0)&&!(world.jump?.falling&&world.jump.height>=DIVE.minHeight))basicAttack(); // the kept press is a swing, never a dive
  syncAirCombat();if(!airOn())return;
  world.jump.max=jumpsFor(M.jumpLevel(state),Tester.isTester(state));comboMeter.window=touchFight?COMBO.windowTouch:COMBO.window;
  if(pendingLeft>0&&(pendingLeft-=dt)<=0)pendingPress=null;else if(pendingPress)firePending();
  if(plungeCast&&!world.jump.diving)plungeCast=null; // the jump was cut short (a cut-scene, a throw): nothing is cast
  if(plungeCast?.drift&&active){const d=plungeCast.drift,step=Math.min(dt,d.left);if(step>0){moveExplorer(d.x*step,d.z*step);d.left-=step;}}
  if(slideCombo.active)fireSlide(slideCombo.poll(performance.now()/1000));
  // The air look of the fight buttons: on while a press would be an air move, with the pad showing the dive on the way down. One class write per change.
  {const j=world.jump,look=!airWindow(j)?'':j.falling&&j.height>=DIVE.minHeight?'air dive':'air';if(look!==airLook){airLook=look;const cluster=$('#hud .skills');cluster.classList.toggle('air',!!look);cluster.classList.toggle('dive',look==='air dive');}}
  if(active&&jumpInput.wants(world.jump,dt))tryJump();
  stepHold(dt,active);
  if(!combatActive)return;
  for(let i=0;i<4;i++)airCooldowns[i]=Math.max(0,airCooldowns[i]-dt);
  comboMeter.step(dt);stepCounter(dt);
  if(sureLeft>0){sureLeft-=dt;if(sureLeft<=0)combat.edge.sure=false;}
  combat.edge.bonus=actionHandler?1:streak.bonus;combat.edge.launch=actionHandler?0:AIR.launch;
}
combat.edge.spent=()=>{sureLeft=0;};
// The three moves (moves.ts): the Lob aims at the creature the red ring is on, the air dash turns to the stick, and a Quake that
// lands on a chain of three hits or more ends it as a finisher (a Quake that opens a chain is its launcher).
combat.edge.target=()=>world.currentTarget();combat.edge.stick=()=>world.stickAngle();
let quakeFinisher=false,skyFactor=1;
combat.edge.begin=move=>{if(!airOn())return 1;if(move==='skyquake')return skyFactor;if(move!=='quake')return 1;quakeFinisher=comboMeter.finisherReady;comboKind=quakeFinisher?'dive':'launcher';return quakeFinisher?COMBO.finisher:1;};
combat.edge.end=move=>{if(move!=='quake')return;comboKind=null;if(quakeFinisher&&comboMeter.finished){world.fx?.text({x:world.position.x,y:1.2,z:world.position.z},t('FINISHER!'),'crit big');tone('crit');}quakeFinisher=false;};
/** The three moves are in the skill slots: jumping is on and no disguise is worn (a disguise keeps its own four). */
function movesOn(){return airOn()&&!state.gear.disguise;}
/** The explorer's own skills for a weapon with `special`: the three moves and the weapon's (or uniform's) own special on the crown while jumping is on, else the four starting skills. */
function ownSkills(special:string):readonly {name:string;icon:string;cd:number}[]{const own=SPECIALS[special]??SPECIALS.fist;return airOn()?[...MOVE_SKILLS.slice(0,3),own]:[...BASE_SKILLS,own];}
/**
 * The air swing (moves.ts, 'Sky Spin'): one spin that hits all round and hangs in the air a moment. It is what the attack
 * button does while rising with paws or a blade; the fourth skill's level ('Attack chain' at the bench) raises it.
 */
function airSwing(){
  if(combatTimers.attackCooldown>0||!started||uiBlocked()||visiting)return false;prepareCombatWeapon();
  const weapon=M.weaponStats(state),level=skillTuning(3,M.skillLevel(state,3)).damage;
  // Paws spin; a blade's spin is a slash as long as the blade, in its colour (air-cast.ts airSwingFor).
  const shape=airSwingFor(weapon,AIR_MOVES.swing.radius);if(shape.shape!=='spin'&&shape.shape!=='slash')return false;
  if(!combat.airSwing(level,shape.radius,shape.color))return false;
  const blade=shape.shape==='slash',h=world.jump.height;
  combatTimers.attackCooldown=AIR_MOVES.swing.cooldown/Math.max(.2,1+M.activeStats(state).haste);world.jump.stall(AIR_MOVES.swing.hover);world.airSpin(.3);
  // The whole circle it hits, at the explorer's height: a thin mark under a blade (its trail is the swoosh), the swoosh itself for paws.
  if(blade)world.fx?.slash(world.position,world.facing,shape.radius,shape.color,{...HIT_AREA_ARC,arc:6.2,y:h+.5});else world.fx?.slash(world.position,world.facing,shape.radius,shape.color,{arc:6.2,y:h+.9,life:.2,thick:.3});
  world.playerAttack(weapon.kind==='sword'?'sword':'fist');tone('swing');emitAction({kind:'basic'});
  return true;
}
// A critical from the air (a jump in progress, or a dive / sky quake that started from one) is worth more than one from the ground.
combat.edge.crit=()=>{if(!airOn())return undefined;const from=strikeFrom??world.jump;return from.jumps>=1&&(strikeFrom!==null||from.height>0)?M.AIR_CRIT_DAMAGE:undefined;};
/** `e`: the creature the explorer walked up to (tap, auto-attack); a press of the attack key or pad passes none. */
function basicAttack(e?:Enemy){
  if(ctfApi?.active&&!ctfApi.canAct)return;
  if(swim.blocksActions())return; // no attacks while swimming (swim-rules.ts)
  if(!started||uiBlocked()||visiting||world.lesson?.swing(!!e))return; // the first fight waits for a press of Attack (features/tutorial-fight.ts)
  // The dive is its own move: a press while falling from height starts it even while the last swing's cooldown still runs.
  if(!e&&world.jump?.airborne&&!world.jump.diving&&world.jump.falling&&world.jump.height>=DIVE.minHeight&&pressKind(world.jump)==='air'&&startDive())return;
  if(combatTimers.attackCooldown>0){if(!e)pressBuffer.press();return;} // kept a moment: it swings when the cooldown ends (press-buffer.ts)
  lastSwingAt=performance.now(); // a press right after this keeps swinging instead of using a thing (attack-intent.ts)
  // In the air: a press while falling is the dive; otherwise a quick, lighter swing (a whiff still swings).
  const jump=world.jump;
  if(jump?.airborne){
    // The air window (jump-rules.ts): shut late in the fall, where a press waits and becomes the ground attack on landing.
    if(pressKind(jump)!=='air'){if(!e)bufferPress({kind:'attack'});return;}
    if(!e&&jump.falling&&jump.height>=DIVE.minHeight&&startDive())return;
    prepareCombatWeapon();const weapon=M.weaponStats(state),cd=(weapon.cd??.4)/Math.max(.2,1+M.activeStats(state).haste)*AIR.swing;
    // With paws or a blade the swing in the air is the spin of the moves (a gun keeps shooting).
    if(combat.edge.moves&&weapon.kind!=='gun'&&weapon.kind!=='rod'){airSwing();return;}
    if(combat.basic(e,actionHandler?1:AIR.swing)){combatTimers.attackCooldown=cd;const volt=weapon.shot==='volt';world.playerAttack(weapon.kind,volt?'#bfefff':undefined);if(weapon.kind==='gun'&&!actionHandler)jump.stall(AIR_WEAPON.recoil);tone(volt?'zap':weapon.kind==='gun'?'shoot':weapon.kind==='sword'?'swing':'punch');emitAction({kind:'basic',targetId:e?.id});}
    else if(!e&&weapon.kind!=='rod'){combatTimers.attackCooldown=cd*.6;world.playerAttack(weapon.kind);tone('swing');}
    return;
  }
  prepareCombatWeapon();
  if(combat.basic(e)){const stats=M.activeStats(state),weapon=M.weaponStats(state);combatTimers.attackCooldown=(weapon.cd??.4)/Math.max(.2,1+stats.haste);const volt=weapon.shot==='volt',step=combat.edge.chain?combat.chainLast:-1;
    // The chain's three presses (five-rules.ts): cut, back-cut, overhead with a blade; jab, jab, hook with paws; the third lands heavier, and a gun's is a double shot.
    if(step<0)world.playerAttack(weapon.kind,volt?'#bfefff':undefined);else{world.playerAttack(weapon.kind,volt?'#bfefff':undefined,step as 0|1|2,step===2);if(step===2){world.fx?.shake(.07);if(weapon.kind==='gun')setTimeout(()=>tone(volt?'zap':'shoot'),90);}}
    tone(volt?'zap':weapon.kind==='gun'?'shoot':weapon.kind==='sword'?'swing':'punch');emitAction({kind:'basic',targetId:e?.id});}
  // Nothing in reach but a breakable tree or stone (breakables.ts): face it and strike it.
  else if(!e&&chopScenery()){/* struck */}
  // Nothing in reach: the hero still swings (with jumping on), so the button never looks dead; a pond, a tree, a stall or a friend in front answers it (village-fun.ts).
  else if(!e){const weapon=M.weaponStats(state);if(weapon.kind!=='rod'){const poked=pokeScenery(weapon.kind==='gun'?Math.min(10,weapon.range??8):Math.max(1.6,weapon.range??1)+.6);if(airOn()||poked){combatTimers.attackCooldown=(weapon.cd??.4)*.6;world.playerAttack(weapon.kind);tone('swing');}}}
}
world.onAttackEnemy=basicAttack;
/** The tooltip and long-press tip of skill slot i, with the numbers at the current level (skill-info.ts). */
const skillTips=new Map<string,string>();
/** Memoised by everything the text depends on (skill, level, weapon, disguise, language): the tooltip is rebuilt only when one of them changes, not eight times a second. */
function currentSkillTip(i:number){const disguise=state.gear.disguise,weapon=M.weaponStats(state),skill=skillList()[i],level=disguise?0:M.skillLevel(state,i),special=weapon.special??'fist',key=`${i}|${skill.name}|${level}|${special}|${weapon.kind}|${disguise??''}|${getLanguage()}|${+airOn()}`;let tip=skillTips.get(key);if(tip===undefined){if(skillTips.size>200)skillTips.clear();tip=skillTip(skill,i,{special,weaponKind:weapon.kind,level,disguise,moves:airOn()});skillTips.set(key,tip);}return tip;}
const readyWas=[0,0,0,0],readyAir=[false,false,false,false];
// Long-press a skill button (phones have no hover): its tip shows for a few seconds and the press does not cast.
{let hide=0;const tipEl=document.createElement('div');tipEl.id='skill-tip';tipEl.hidden=true;tipEl.setAttribute('role','status');document.body.append(tipEl);
  document.querySelectorAll<HTMLButtonElement>('.skill').forEach((button,i)=>{
    mountLongPress(button,()=>{tipEl.textContent=currentSkillTip(i);tipEl.hidden=false;clearTimeout(hide);hide=window.setTimeout(()=>{tipEl.hidden=true;},3500);},()=>started&&!document.hidden&&!uiBlocked());});}
function skillList(){const disguise=state.gear.disguise?M.DISGUISES[state.gear.disguise]:null;return disguise?.skills??ownSkills(M.weaponStats(state).special??'fist');}
function skill(index:number){
  if(ctfApi?.active&&!ctfApi.canAct)return;
  if(swim.blocksActions())return; // no skills while swimming
  if(!started||uiBlocked()||visiting||!Number.isInteger(index)||index<0||index>3||!skillList()[index])return; // with the moves on the fourth slot is empty
  prepareCombatWeapon();
  // A move's air form has its own cooldown. A Quake whose air form is still cooling down is the plain dive (ready, it is the heavy one below).
  const airForm=movesOn()&&!actionHandler&&world.jump?.airborne&&pressKind(world.jump)==='air'?moveAt(index):null;
  if(airForm==='quake'&&airCooldowns[index]>0){startDive();return;}
  if((airForm?airCooldowns:cooldowns)[index]>0)return;
  const disguise=state.gear.disguise,weapon=M.weaponStats(state),skills=skillList(),own=movesOn()?moveAt(index):null;
  // Two of the starting skills have an air form (solo): Breeze Step dashes at its height, Root Quake plunges for a wider shockwave.
  const jump=world.jump,press=jump?.airborne?pressKind(jump):'ground';if(press==='buffer'){bufferPress({kind:'skill',index});return;}
  // A disguise skill pressed in the air follows its class (air-cast.ts): cast up there, a plunge onto the ground, or a movement that takes the jump over.
  if(disguise){const plan=!actionHandler&&airOn()?airCastPlan(DISGUISE_KITS[disguise]?.[index],press):'ground';if(plan==='ground')castDisguise(disguise,index);else if(plan!=='buffer')airDisguise(disguise,index,plan);return;}
  const air=!actionHandler&&!disguise&&press==='air'?(own?{...AIR,height:jump.height}:index===1||index===2?AIR:undefined):undefined;
  if(!(disguise?combat.disguise(disguise,index):combat.skill(index,weapon.special??'fist',air)))return;
  if(air&&index===1)jump.hold(own?AIR_MOVES.dash.hover:.24);if(air&&index===0)jump.stall(AIR_MOVES.rain.gap*AIR_MOVES.rain.shots);if(air&&index===2){skyQuake={height:jump.height,jumps:jump.jumps};if(!jump.dive()){jump.diving=true;jump.diveFrom=jump.height;jump.velocity=-34;}}
  {const time=M.skillCooldown(state,index,skills[index].cd,!!disguise)/Math.max(.2,1+M.activeStats(state).haste);if(air&&own){airDurations[index]=time;airCooldowns[index]=time;}else{skillDurations[index]=time;cooldowns[index]=time;}}
  // The skill's name pops over the explorer in its slot's colour (feel-rules.ts), like the reference's cast callout.
  world.fx?.text({x:world.position.x,y:SKILL_NAME_RISE+(world.jump?.height??0),z:world.position.z},t(air?(own?AIR_NAMES[index]:index===1?'Sky Step':'Sky Quake'):skills[index].name),`skillname s${index}`);
  if(!actionHandler)change(()=>recordEvent(state,'skill'));if(!disguise&&index===0){if(!own)world.spinT=2.2;else world.playerAttack(weapon.kind==='sword'?'sword':'fist');}else if(disguise?(disguise==='dz_knight'&&index===1)||(disguise==='dz_vietnam'&&index===1):index===1)world.fx?.burst(world.position,{n:10,color:'#f3e2bd',size:.14,speed:3,up:2,y:.1});tone(skillSound(index,disguise,weapon.special));emitAction({kind:'skill',index,special:disguise??weapon.special});
}
let dying=false;
function checkDefeat(){if(!started||state.hp>0||dying)return false;if(dungeonApi?.active){dungeonApi.knockedOut();return true;}if(ctfApi?.active||rescueApi?.active){state.hp=1;return true;}/* Flag Rush respawns by its own rules: a match never drops a death bag */world.story?.fell();if(actionHandler){dying=true;void perform<{dropped?:boolean}>('die',{x:world.position.x,z:world.position.z}).then(r=>{dying=false;endFishing();resetCombat();rebuildHomePresentation('home');world.refreshPlayer();if(r)deathDialog(!!r.dropped);else toast('You are safe at home.','🏡');});return true;}endFishing();resetCombat();const bag=change(()=>M.die(state,world.position.x,world.position.z));rebuildHomePresentation('home');world.refreshPlayer();deathDialog(!!bag);return true;}
/** The knock-out card: where the backpack went (death-bags.ts) and what stays safe. */
function deathDialog(dropped:boolean){openDialog('death','A little rest, then try again',`<div class="grow-illustration">${dropped?'🎒':'🌷'}</div><p class="center">${dropped?'Your backpack dropped where you fell. Walk back to the pink bag within 7 days to pick everything up.':M.keepsBag(state)?t('Your backpack is safe.'):t('Your backpack was empty, so nothing was lost.')}</p><p class="center muted">Your level, energy, worn gear and chest are safe.</p><button class="primary wide" data-action="close">Back on my feet →</button>`,'EVERY EXPLORER TAKES A TUMBLE');}
world.onDamage=(amount,source='melee',enemyId,cls='body')=>{
  // A ground attack passes under a jump (jump-rules.ts). Online this client is the room's host when it gets here, so a
  // dodged blow is simply never reported; the server still checks every hit that is.
  if(airOn()&&dodges(cls,world.jump.height)){if(started&&!visiting)dodged(perfectDodge(cls,world.jump.height,world.jump.airTime,touchFight));return;}
  if(!(amount>0))return;
  if(actionHandler&&!dungeonApi?.active){if(enemyId&&network.role==='host')network.reportDamage?.(enemyId,source);return;}
  if(combatTimers.invulnerable>0||combat.invulnerable||(source==='melee'&&(combat.statuses.flight??0)>0)||!started||(!network.role&&uiBlocked())||visiting)return;
  // The knight's raised shield stops blows and shots from creatures in front (combat.blocks).
  // A shot is also bounced back at its shooter (combat.reflect; world.ts flies the ball home).
  {const from=enemyId?world.enemies.find(e=>e.id===enemyId):undefined;if(from&&combat.blocks(from)){world.fx?.burst(world.position,{n:6,color:['#fff3c4','#ffffff'],glow:true,size:.12,speed:3,up:2,y:1});if(source==='shot'){combat.reflect(from,Math.hypot(from.x-world.position.x,from.z-world.position.z)/DZ.block.speed);tone('hit');}return;}}
  // Bloom's ward (pet-surge.ts): poison, lava and storms pass by for a few seconds.
  if(source==='hazard'&&(combat.statuses.ward??0)>0)return;
  // The pets' guards (pet-guard.ts): a block, a counter, a distraction; what is left of the hit lands.
  if(enemyId){amount=combat.guardIncoming(amount,source,world.enemies.find(e=>e.id===enemyId));if(!(amount>0))return;}
  const defense=M.activeStats(state).defense+combat.defenseBonus+(combat.statuses.armor>0?80:0);let damage=Math.max(1,Math.round(amount*60/(defense+60)));
  if(world.lesson&&!(damage=world.lesson.bite(damage,enemyId,M.maxHp(state))))return; // a creature of the first fight bites only in its ring, never below 60% health
  if(fishGame)endFishing('The fish got away when you were hit.');
  state.hp=Math.max(0,state.hp-damage);if(state.hp<=0&&combat.surge.revive()){state.hp=Math.max(1,Math.round(M.maxHp(state)*SURGE.revive));surgeView.revived();}dungeonApi?.noteDamage(damage);combatTimers.invulnerable=.55;comboMeter.break();if(airOn())streak.hurt(damage);world.hurtFeedback(damage,enemyId?world.enemies.find(e=>e.id===enemyId):null);tone('hurt');emit('playerHurt',{amount:damage,source});vibrate(60);$('#damage-flash').classList.add('active');setTimeout(()=>$('#damage-flash').classList.remove('active'),160);
  checkDefeat();
  updateHud();
};
world.onHazardEnemy=(enemy,damage)=>hit(enemy,damage,0,undefined,true,true);
// Summons creatures can fight (combat.ts SUMMON_HP): this explorer's are combat's; offline a blow on one is settled
// here, online the server owns their health (it answers with decoyHp, applyDecoyHp below).
world.localDecoys=()=>combat.decoys();
world.playerBlocks=from=>combat.blocks(from);
world.onDecoyDamage=(owner,id,amount,source,enemyId)=>{
  if(network.role){if(network.role==='host'&&enemyId)network.reportDecoy?.(owner,id,enemyId,source);return;}
  if(owner===null)combat.hurtAlly(id,amount);
};
watchTabScroll($('#dialog-body'));
const gardenGuide=mountGardenGuide({world,hud:$('#hud'),state:()=>state,bedAt:i=>M.bedPosition(state,i),active:()=>started&&!uiBlocked()&&!visiting&&!world.interior&&state.hp>0&&world.state===state&&world.planet==='home'&&!fightNear(world.enemies,world.position.x,world.position.z),key:activeKey,goal:()=>chapterGoal,quiet:()=>!!momentTips?.shown,off:guideIsOff,keep:()=>!!world.story?.tracker(),setOff:()=>{setGuideOff(true);questWalk.point(null);}});frameListeners.add(dt=>gardenGuide.frame(dt)); // never during a fight near the explorer (creatures chasing a neighbour 40 m away used to hide it for good)
/**
 * Chapter 1 of a new save points the way by itself (FIX-PLAN 4.6): the trail and the edge arrow go to the next step's
 * place, read five times a second; a ripe bed first while the step is the harvest; nothing while crops only grow or the
 * explorer is already there. The pointer's × turns it off for this save (kept in this browser); a tap on the quest tracker
 * turns it back on.
 */
let chapterGoal:(GuideGoal&{radius:number})|null=null,goalClock=0,guideOff=false,guideOffKey='',manualGuide=false;
function guideIsOff(){const key=`zoo-guide-off:${activeKey()}`;if(key!==guideOffKey){guideOffKey=key;manualGuide=false;try{guideOff=localStorage.getItem(key)==='1';}catch{guideOff=false;}}return guideOff||!manualGuide&&(world.story?.tracker()?!state.firstRun:guideFinished(state));}/* the story points the way for a new player until the pointer's × is pressed, for the others after a tap on the tracker */
function setGuideOff(off:boolean){manualGuide=!off;guideOff=off;if(!off){try{localStorage.removeItem('zoo-guide-seconds:'+activeKey());}catch{/* session only */}}guideOffKey=`zoo-guide-off:${activeKey()}`;try{if(off)localStorage.setItem(guideOffKey,'1');else localStorage.removeItem(guideOffKey);}catch{/* lasts for this visit */}}
const GOAL_LABEL:Record<string,string>={sell:'🧺 Sell at the market',shop:'🗡️ Buy or craft here',upgrade:'💎 The wishing crystal',fish:'🎣 Fish here',cook:'🍳 Cook here',travel:'🚀 Your starship',enemy:'⚔️ Defeat creatures'};
function findChapterGoal():(GuideGoal&{radius:number})|null{
  const story=!!world.story?.tracker();
  if(!started||!story&&!chapterOneGuide(state)||guideIsOff()||uiBlocked()||visiting||world.interior||world.planet!=='home'||world.state!==state)return null;
  const x=world.position.x,z=world.position.z,step=storyStep(state.progression.story.index,state),now=Date.now();
  if(!story&&step.event==='harvest'&&!fightNear(world.enemies,x,z)){const i=state.plots.findIndex(p=>p.crop&&M.cropProgress(p,now)>=1);if(i>=0){const at=M.bedPosition(state,i),far=Math.hypot(at.x-x,at.z-z);return far>4&&far<GARDEN_GUIDE.reach?{x:at.x,z:at.z,radius:1.2,label:'🧺 Ripe! Harvest here'}:null;}}
  const goal=questTarget();if(!goal||goal.place==='bag')return null;
  if(goal.label)return {x:goal.target.x,z:goal.target.z,radius:goal.target.radius,label:goal.label,keep:true};
  if(goal.place==='plot'&&state.plots[goal.target.index!]?.crop)return null; // every bed is growing: nothing to walk to yet
  const e=goal.target;return {get x(){return e.x;},get z(){return e.z;},radius:e.radius,label:goal.place==='plot'?(isTouch()?'🌱 Tap a bed to plant':'🌱 Click a bed to plant'):GOAL_LABEL[goal.place]??'✨ Your next goal'};
}
frameListeners.add(dt=>{goalClock+=dt;if(goalClock<.2)return;goalClock=0;const was=chapterGoal;chapterGoal=findChapterGoal();if(chapterGoal||was)questWalk.point(chapterGoal);});
/** One-time moment tips on a new save (moment-tips.ts): a small bubble beside the bed, the creature, the drop or the backpack. */
const momentTips=mountMomentTips({hud:$('#hud'),state:()=>state,active:()=>started&&!uiBlocked()&&!visiting&&!placement&&!fishGame&&!world.interior&&state.hp>0&&world.state===state,
  facts:()=>{
    const x=world.position.x,z=world.position.z,d=(p:{x:number;z:number})=>Math.hypot(p.x-x,p.z-z),home=world.planet==='home',now=Date.now();
    type At={x:number;y:number;z:number}|null;let emptyBed:At=null,ripeBed:At=null,creature:At=null,drop:At=null;
    if(home&&state.counters.harvests===0){const fresh=state.plots.every(p=>!p.crop);let best=6;state.plots.forEach((p,i)=>{const at=M.bedPosition(state,i),far=d(at);if(p.crop){if(!ripeBed&&far<14&&M.cropProgress(p,now)>=1)ripeBed={x:at.x,y:1,z:at.z};}else if(fresh&&far<best){best=far;emptyBed={x:at.x,y:1,z:at.z};}});}
    let near=8;for(const e of world.enemies){if(e.hp<=0||e.boss)continue;const far=d(e);if(far<near){near=far;creature={x:e.x,y:2.2,z:e.z};}}
    for(const o of drops.sim.drops)if(o.resting&&d(o)<10){drop={x:o.x,y:o.y+.9,z:o.z};break;}
    const equip=storyStep(state.progression.story.index,state).condition==='equipped'&&!state.gear.weapon&&Object.keys(state.bag).some(id=>(state.bag[id]??0)>0&&M.ITEMS[id]?.slot==='weapon');
    return {touch:isTouch(),emptyBed,ripeBed,creature,drop,equip};
  },screen:(x,y,z)=>world.screen(x,y,z),bag:()=>document.querySelector<HTMLElement>('#hud .top-actions [data-action="bag"]'),seen:(id:FirstSeen)=>void perform('firstRunSeen',{id},{quiet:true})});
frameListeners.add(dt=>momentTips.frame(dt));
// Placed decorations: a tap at home opens Move / Turn / Pack away over the item; it closes when the explorer walks off (decor-move.ts).
const decorMenu=mountDecorMenu($('#hud'),{state:()=>state,usable:()=>started&&!visiting&&!modal&&!placement&&!flight&&state.planet==='home'&&world.planet==='home'&&world.state===state&&!world.interior&&state.hp>0,hero:()=>world.position,screen:(x,y,z)=>world.screen(x,y,z),icon:id=>mini(id),esc,move:beginMove,turn:turnDecor,pack:packDecor});frameListeners.add(()=>decorMenu.frame());
world.onEnvironmentEvent=event=>{if(event.message)toast(event.message,'🌍');save();updateHud();};
/**
 * Other explorers' summons that creatures can fight (their pose's decoys, world.remoteDecoys), drawn with ours: each
 * gets a stable id from its owner and its own id, so the view keeps the same model while it lives.
 */
const remoteSummonIds=new Map<string,number>();let remoteSummonSerial=1e6;
combatView.extraAllies=()=>{
  if(!network.role)return [];const remote=world.remoteDecoys();if(!remote.length)return [];
  if(remoteSummonIds.size>256)remoteSummonIds.clear();
  return remote.map(d=>{const key=d.owner+':'+d.id;let id=remoteSummonIds.get(key);if(id===undefined)remoteSummonIds.set(key,id=++remoteSummonSerial);return {id,kind:d.kind as CombatAlly['kind'],x:d.x,z:d.z,life:d.life,cooldown:0,orbit:0,hp:d.hp,maxHp:d.maxHp};});
};
function resetCombat(){world.clearSkillWind();airCooldowns.fill(0);plungeCast=null;world.airCarry=0;world.castAirT=0;world.jump.cancel();jumpInput.clear();comboMeter.reset();streak.clear();attackHold.clear();sureLeft=0;chainSum=null;chainNoteLeft=0;chainLive=false;powerWind=null;powerDive=0;powerFx.clear();showCombo();combat.reset();surgeView.clear();combatTimers.reset();combatView.clear();skillFx.clear();world.movementLocked=false;world.playerFlying=false;world.playerStealth=false;}

function rebuildHomePresentation(planet:M.PlanetId){
  const shared=network.role&&world.planet===planet, enemies=shared?world.enemySnapshots():null,environment=shared?world.environmentSnapshot():null;
  world.build(planet);if(enemies)world.applyEnemySnapshots(enemies);if(environment)world.applyEnvironmentSnapshot(environment);
}
const sharedKills=new Set<string>();
export const gameBridge:GameBridge={
  getState:()=>state,getWorld:()=>world,
  getPresence:()=>({y:house.poseY(world.position.y+world.jump.height),x:world.position.x,z:world.position.z,facing:world.facing,planet:world.planet,name:state.name,color:state.color,level:state.level,hp:state.hp,maxHp:M.maxHp(state),gear:state.gear,moving:world.moving,swim:swim.mode(),visible:!document.hidden,visual:world.visualSnapshot(),dog:(()=>{const dog=world.ownDog?.();return dog!==null&&dog!==undefined&&M.dogWorn(state.gear)&&dogFollows(world.planet,world.position,!!world.interior)?dog:null;})()}),
  getOfflineState:()=>{try{return M.parseSave(localStorage.getItem(activeKey()));}catch{return null;}},
  applyState(next){fishingEpoch++;mysteryCaller=newMysteryCaller();fishingView.dropMystery();if(flight)exitSpace();shipSequence?.reset();arriving=false;autopilotTarget=null;homeQueued=false;state=next;applyMovePad();graphics.setResolution(state.settings.renderRes??'auto');world.applyGraphics(graphics.profile,graphics.ratio);const nameInput=document.querySelector<HTMLInputElement>('#name-input');if(nameInput)nameInput.value=state.name;visiting=null;visitHome=null;world.state=state;resetCombat();world.build(state.planet);world.refreshPlayer();if(modal==='bag')inventory();else if(modal==='quests')quests();else if(modal)closeDialog();updateHud();updateLabels();},
  setPersistence(handler){persistence=handler;},
  setActionHandler(handler){actionHandler=handler;world.authoritativeAction=handler?intent=>handler(intent).then(reply=>reply.result):undefined;},
  applyAuthoritativeState(next){
    const planetChanged=next.planet!==state.planet,wasDead=state.hp<=0;const heldRod=M.ITEMS[state.gear.weapon??'']?.weapon?.kind==='rod'?state.gear.weapon:undefined;const previousGear=JSON.stringify(state.gear),wasFishing=!!world.fishing&&world.fishing!=='idle',plotsChanged=next.plots.length!==state.plots.length,decorChanged=JSON.stringify(next.decorations)!==JSON.stringify(state.decorations);
    const beforeLevel=state.level;const current=state as unknown as Record<string,unknown>;for(const key of Object.keys(current))if(!Object.hasOwn(next,key))delete current[key];Object.assign(state,next);if(wasFishing&&!planetChanged){const rod=contextGear.forFishing(state);if(rod)state.gear.weapon=rod;}else if(!planetChanged&&gearWater&&heldRod&&(state.bag[heldRod]??0)>0)state.gear.weapon=heldRod;const gearChanged=JSON.stringify(state.gear)!==previousGear;levelCheck(beforeLevel);if(planetChanged){visiting=null;visitHome=null;world.state=state;endFishing();resetCombat();world.build(state.planet);world.refreshPlayer();if(wasDead)toast('You are safe at home.','🏡');}if(!visiting){world.state=state;if(plotsChanged){const position=world.position.clone();rebuildHomePresentation(state.planet);world.position.copy(position);}else{world.syncCrops();if(decorChanged)world.syncDecorations();}if(gearChanged)world.refreshPlayer();world.syncDropped();}
    updateHud();updateLabels();
  },
  spawnNetworkDrop,removeNetworkDrop,releaseNetworkDrop(id){for(const meta of networkDrops.values())if(meta.drop.id===id)meta.drop.releaseAt=0;},clearNetworkDrops(){networkDrops.clear();drops.clear();},
  applyAuthorityHealth(delta,died){if(delta<0){world.hurtFeedback(-delta);tone('hurt');emit('playerHurt',{amount:-delta,source:'server'});if(fishGame)endFishing('The fish got away when you were hit.');}if(died){visiting=null;visitHome=null;world.state=state;endFishing();resetCombat();world.build(state.planet);world.refreshPlayer();closeDialog();toast('You are safe at home.','🏡');}updateHud();},
  setNetworkHooks(hooks){network=hooks;world.networkRole=hooks.role;},
  applyRemoteHit(id,damage,stun=0,impact){const enemy=world.enemies.find(e=>e.id===id);if(enemy)hit(enemy,damage,stun,impact,true);},
  applyRemoteStatus(id,kind,duration){const enemy=world.enemies.find(e=>e.id===id);if(enemy)world.statusEnemy(enemy,kind,Math.min(12,duration));},
  applyRemoteMove(id,x,z){const enemy=world.enemies.find(e=>e.id===id);if(enemy)moveEnemy(enemy,x,z);},
  applySharedKill(id,xp,boss,type){if(sharedKills.has(id))return;sharedKills.add(id);if(sharedKills.size>500)sharedKills.delete(sharedKills.values().next().value!);const enemy=world.enemies.find(e=>e.id===id);grantDefeat({id,xp,boss,type,x:enemy?.x,z:enemy?.z});},
  applyRemoteEffect(effect){showEffect(effect);},
  applyRemoteDamage(amount,source){world.onDamage(amount,source==='shot'||source==='hazard'?source:'melee');},
  applyGuard(event){petGuardView.show(event);},
  applySurge(event){if(event.revived)surgeView.revived();else if(!surgeLocal())surgeView.show(event);},
  applyDecoyHp(id,hp,kind,x,z){
    // The server's copy of a summon may carry another id than this browser's: the same kind nearest the spot then.
    const ally=combat.allies.find(a=>a.id===id&&a.kind===kind)??combat.allies.filter(a=>a.kind===kind&&a.hp!==undefined&&Math.hypot(a.x-x,a.z-z)<4).sort((a,b)=>Math.hypot(a.x-x,a.z-z)-Math.hypot(b.x-x,b.z-z))[0];
    if(ally)combat.setAllyHp(ally.id,hp);
  },
  setVisiting(owner,home){
    if(owner&&owner===visiting&&home&&visitHome){
      const expanded=home.plots&&home.plots.length!==visitHome.plots.length,decorChanged=JSON.stringify(home.decorations??[])!==JSON.stringify(visitHome.decorations);
      if(home.name)visitHome.name=home.name;if(home.discovered)visitHome.discovered=[...home.discovered];visitHome.plots=structuredClone(home.plots??visitHome.plots);visitHome.decorations=structuredClone(home.decorations??visitHome.decorations);visitHome.farm=M.parseFarm((home as {farm?:unknown}).farm);visitHome.helper=M.parseHelper((home as {helper?:unknown}).helper);Object.assign(visitHome,{friends:structuredClone((home as {friends?:unknown}).friends??[])});
      if(expanded){const position=world.position.clone();rebuildHomePresentation('home');world.position.copy(position);world.refreshPlayer();}
      else{world.syncCrops();if(decorChanged)world.syncDecorations();}
      updateLabels();return;
    }
    visiting=owner;resetCombat();closeDialog();
    if(owner&&home){visitHome={...structuredClone(state),name:home.name??state.name,planet:'home',discovered:[...(home.discovered??['home'])],plots:structuredClone(home.plots??state.plots),decorations:structuredClone(home.decorations??[]),farm:M.parseFarm((home as {farm?:unknown}).farm),helper:M.parseHelper((home as {helper?:unknown}).helper),friends:M.parseFriends((home as {friends?:unknown}).friends),bosses:M.parseBosses((home as {bosses?:unknown}).bosses),house:parseHouse((home as {house?:unknown}).house)};world.state=visitHome;rebuildHomePresentation('home');}
    else{visitHome=null;world.state=state;rebuildHomePresentation(state.planet);}
    world.refreshPlayer();$('#visit-banner').hidden=!owner;$('#visit-banner').textContent=t(owner?t('Visiting {owner} · look around their garden',{owner}):'');updateLabels();
  },
  showNotice:message=>toast(message),
  newsNote:note=>{inbox.announce({kind:'other',...note});},inFight:()=>socialHold(world.enemies),
  colossusRally:()=>colossus?.rally()??null,colossusStrike:(id,damage)=>colossus?.botStrike(id,damage),
  botHit:(id,damage)=>{const e=world.enemies.find(x=>x.id===id);if(!botActive()||visiting||!e||e.hp<=0||!Number.isFinite(damage)||damage<=0)return;world.damageEnemy(e,damage,0,false);},
  ownsItem:id=>(state.bag[id]||0)>0||(state.chest[id]||0)>0||Object.values(state.gear).includes(id),
  grantGift:gift=>{
    if(!started||!Number.isFinite(gift.energy)||gift.energy<0)return false;
    if(gift.item&&gift.count>0&&!M.addItem(state,gift.item,gift.count))return false;
    state.energy+=gift.energy;tone('rewardMedium');save();updateLabels();return true;
  },
  botContext:()=>({active:botActive(),ready:botActive()&&!visiting&&!fishGame}),
  dungeonMessage:message=>dungeonApi?.message(message),setDungeonSender:send=>{dungeonSender=send;dungeonApi?.setSender(send);},
  onFrame(listener){frameListeners.add(listener);return()=>frameListeners.delete(listener);},
  onAction(listener){actionListeners.add(listener);return()=>actionListeners.delete(listener);},
};

/** The story step's place (garden, market, outfitters...) while it is not done and the explorer is not already there: the tracker row walks there. */
function questTarget(walk?:true):{place:string;target:Entity;label?:string;spot?:true}|null{
  if(!started||visiting||state.planet!=='home'||world.interior||world.state!==state||!walk&&fightNear(world.enemies,world.position.x,world.position.z))return null; // a tap on the tracker walks on, away from a fight too
  const story=world.story?.target(walk);if(story!==undefined)return story;
  const entry=progressEntries(state,'story')[0],step=storyStep(state.progression.story.index,state),place=entry&&!entry.complete?questPlace(step):null;
  // Steps with no place still point somewhere (first-run.ts): a creature for "defeat" and "use skills", the backpack for "equip".
  if(!place&&entry&&!entry.complete){if(step.event==='kill'||step.event==='skill'){const e=nearestCritter(world.enemies,world.position.x,world.position.z);return e&&Math.hypot(e.x-world.position.x,e.z-world.position.z)>4?{place:'enemy',target:e as unknown as Entity}:null;}if(step.condition==='equipped')return {place:'bag',target:null as unknown as Entity};}
  if(!place)return null;
  const target=world.entities.find(e=>e.kind===place&&(place!=='plot'||!state.plots[e.index!]?.crop))??world.entities.find(e=>e.kind===place);
  return target&&Math.hypot(target.x-world.position.x,target.z-world.position.z)>7?{place,target}:null;
}
function walkToQuest(){setGuideOff(false);const goal=questTarget(true);if(!goal)return false;tone('click');if(goal.place==='bag'){bagMode='bag';inventory();}else if(goal.place==='enemy'){closeDialog();world.select(goal.target);}else if(goal.label){closeDialog();if(!goal.spot)world.select(goal.target);questWalk.start(goal.target,goal.spot);}else{go(goal.place);if(world.selected===goal.target)questWalk.start(goal.target);}return true;}
/** The guided quest walk (quest-walk.ts, FIX-PLAN 5.3): auto-fight holds back on the way unless attacked; a dotted trail shows the way. */
const questWalk=new QuestWalk({get position(){return world.position;},get route(){return world.route;},get selected(){return world.selected;},get destination(){return world.destination;},get keys(){return world.keys;},get joystickInput(){return world.joystickInput;},get enemies(){return world.enemies;},select:e=>world.select(e),walkTo:(x,z)=>world.walkTo(x,z),get scene(){return world.scene;},ground:p=>terrainHeight(world.environment.layout,p),path:to=>world.findPath(new Vector3(to.x,0,to.z))});
function go(kind:string){closeDialog();const entities=world.entities.filter(e=>e.kind===kind);const entity=kind==='plot'?entities.find(e=>!world.state.plots[e.index!]?.crop)||entities[0]:entities[0];if(entity){world.select(entity);toast(`Off to ${kind==='plot'?'the garden':entity.name.toLowerCase()}…`,'👣');}else toast('That place is back in Clover Village.','🏡');}
// ---- The starship: take-off, a piloted flight between planets, and landing ----
const SCENERY_KITS={scenery:sceneryKit,wilds:wildsKit,bright:brightKit,harsh:harshKit,dressing:dressingKit,places:placesKit};
shipSequence=new ShipSequence(world,tone);const ship=shipSequence;
const spaceHome=mountSpaceHome($('#space-hud'));
const spaceKeys=new Set<string>(),boostPointers=new Set<number>();let spacePointer:{pointerId:number;x:number;y:number}|null=null,boostHeld=false;
/** The files another planet shows: its scenery, and the creatures that live away from home. */
const planetArt=(id:M.PlanetId)=>Promise.all([...kitsFor(id).map(name=>SCENERY_KITS[name].load()),...(id==='home'?[]:[creatureKit.also(planetCreatures(id))])]);
const prefetch=(id:M.PlanetId)=>void planetArt(id);
function leaveWorld(){if(house.inside)house.house.leave();/* the globe's Fly here starts indoors */closeDialog();resetCombat();cancelPlacement();endFishing();world.destination=null;world.route=[];world.selected=null;world.marker.visible=false;world.ring.visible=false;movement.clear();}
async function launch(){
  if(ship.busy||flight||arriving||launchPending)return;launchPending=true;const launchingState=state;
  try{
    if(!spaceView)await lateScreens();if(state!==launchingState)return;
    if(!spaceView){toast('Connection interrupted. Please try again.','🚀');return;}
    const paid=await perform('launch');if(state!==launchingState)return;
    if(!paid){toast(`The starship needs ϟ ${M.LAUNCH_COST} energy to fill its tank.`,'⛽');return;}
    leaveWorld();toast('Lift-off in three, two, one…','🚀');
    ship.launch(()=>warp(()=>{if(state===launchingState)enterSpace();}));
  }finally{launchPending=false;}
}
/** Star-map pick: pay the launch as usual, then the autopilot flies to the planet and lands. */
let autopilotTarget:M.PlanetId|null=null;
async function flyTo(id:M.PlanetId){
  if(ship.busy||flight||arriving||launchPending)return;const r=starRoutes().find(r=>r.id===id);if(!r||r.lock)return;
  autopilotTarget=id;await launch();if(!ship.busy)autopilotTarget=null;
}
/** A quick trip home with the starship, without piloting: the old free ride back. */
/** Set when "return home" is pressed while the ship is still coming down: it takes off again once landed. */
let homeQueued=false;
/** Return home pressed while flying: refuel if the tank is dry (the launch cost, or a free tow with no energy), then the autopilot flies home and lands. */
async function homeFromFlight(){const journey=flight;if(!journey||journey.landing||arriving)return;if(journey.autopilot?.id==='home')return;const plan=refuelForHome(journey.fuel,state.energy,M.LAUNCH_COST);
  if(plan.pay){const paid=await perform('launch');if(flight!==journey)return;if(paid)toast(t('Tank refilled for ϟ {cost}.',{cost:M.LAUNCH_COST}),'⛽');else plan.fuel=Math.max(journey.fuel,40);}
  else if(plan.fuel>journey.fuel)toast('Out of fuel and out of energy: a friendly tow gets you home.','🛟');
  journey.fuel=Math.max(journey.fuel,plan.fuel);journey.setAutopilot('home');spaceHint(t('🧭 Autopilot to {planet}: sit back, or press Skip.',{planet:`${M.PLANETS.home.icon} ${t(M.PLANETS.home.name)}`}),5);tone('cast');}
function flyHome(){if(flight){void homeFromFlight();return;}if(ship.phase==='land'||arriving){if(!homeQueued){homeQueued=true;toast('Heading home once we land…','🚀');}return;}if(ship.busy||flight||launchPending)return;leaveWorld();ship.launch(()=>void arrive('home'));}
function warp(then:()=>void){const flash=$('#warp-flash');flash.classList.add('show');setTimeout(()=>{then();setTimeout(()=>flash.classList.remove('show'),150);},600);}
function enterSpace(){
  flight=new SpaceFlight(state.planet,state.discovered);flight.setAutopilot(autopilotTarget);autopilotTarget=null;spaceView!.build(flight,graphics.level==='low');
  $('#hud').hidden=true;$('#world-labels').hidden=true;$('#space-hud').hidden=false;
  if(flight.autopilot){const p=M.PLANETS[flight.autopilot.id];spaceHint(t('🧭 Autopilot to {planet}: sit back, or press Skip.',{planet:`${p.icon} ${t(p.name)}`}),5);}else spaceHint(matchMedia('(pointer: coarse)').matches?t('Hold anywhere to steer toward your finger · hold {boost} to speed up · fly close to a planet to land',{boost:`<b>${t('Boost')}</b>`}):t('Hold the mouse to steer (or {keys}) · {shift} boosts · fly close to a planet to land',{keys:'<kbd>W</kbd> <kbd>A</kbd> <kbd>D</kbd>',shift:'<kbd>Shift</kbd>'}),5);tone('cast');
}
function exitSpace(){flight=null;spaceView!.hideLabels();clearHeldInput();$('#space-hud').hidden=true;$('#hud').hidden=false;$('#world-labels').hidden=false;}
let hintTimer=0;
function spaceHint(html:string,seconds=5){const hint=$('#space-hint');hint.innerHTML=localizeHtml(html);hint.classList.add('show');clearTimeout(hintTimer);hintTimer=window.setTimeout(()=>hint.classList.remove('show'),seconds*1000);}
function spaceFloat(html:string){const el=document.createElement('div');el.className='space-float';el.innerHTML=localizeHtml(html);$('#space-floats').append(el);setTimeout(()=>el.remove(),1600);}
function tryLanding(){
  if(!flight||flight.landing)return;if(flight.autopilot){flight.skipAutopilot();prefetch(flight.landing!.planet.id);tone('crit');return;}
  const over=flight.over;if(!over){spaceHint('Fly over a planet to land on it.',2);return;}
  if(!flight.land(id=>M.canLand(state,id))){const p=M.PLANETS[over.id];spaceHint(`🔒 The air on ${t(p.name)} is too rough. You need <b>level ${p.level}</b> to land.`,3);tone('hurt');return;}
  prefetch(over.id);tone('crit');$('#land-button').hidden=true;
}
async function onSpaceEvent(event:SpaceEvent){
  switch(event.kind){
    case 'boost':tone('swing');break;
    case 'bump':spaceView!.shake=.5;tone('hit');break;
    case 'empty':spaceHint('⛽ Out of fuel! Tap <b>Return home</b> to refill (ϟ 20) and fly back, or collect <b>stardust</b> ✨.',6);break;
    case 'edge':spaceHint('🌌 This is the edge of the universe. Tap <b>Return home</b> to fly back!',4);break;
    case 'dust':{const journey=flight,reward=await perform<{shard:boolean;nextDust?:{id:number;x:number;z:number}}>('collectStardust',{position:journey?{x:journey.x,z:journey.z}:undefined,dustId:event.id});if(!reward)break;if(journey&&flight===journey&&reward.nextDust){const dust=journey.layout.dust.find(d=>d.id===reward.nextDust!.id);if(dust)Object.assign(dust,reward.nextDust);}spaceFloat(`✨ +14 fuel · +3 ϟ${reward.shard?' · 🌟 Star shard!':''}`);tone(reward.shard?'rewardSmall':'coin');break;}
    case 'discover':{if(!await perform('discover',{id:event.planet,position:flight?{x:flight.x,z:flight.z}:undefined}))break;prefetch(event.planet);const p=M.PLANETS[event.planet];
      spaceHint(`🔭 New planet discovered: <b>${p.icon} ${t(p.name)}</b><br><small>Bosses: ${p.bosses.map(b=>t(ENEMY_TYPES[b]?.name)??b).join(', ')} · landing from level ${p.level}</small>`,6);tone('discover');break;}
    case 'landed':void arrive(event.planet);break;
  }
}
/** Swaps worlds behind a flash, then brings the starship down onto the new pad. */
async function arrive(id:M.PlanetId){
  if(arriving)return;arriving=true;const arrivingState=state,journey=flight;
  const flash=$('#warp-flash');flash.classList.add('show');
  await new Promise(resolve=>setTimeout(resolve,600));
  try{
    if(state!==arrivingState)return;
    const arrived=await perform<{cleansed?:number}|boolean>(id==='home'?'returnHome':'travel',{id});if(state!==arrivingState)return;
    if(!arrived){homeQueued=false;if(journey&&flight===journey){journey.landing=null;journey.autopilot=null;}else ship.reset();return;}
    await Promise.race([planetArt(id),new Promise(resolve=>setTimeout(resolve,2500))]);
    if(state!==arrivingState)return;
    if(flight)exitSpace();
    ship.reset();world.build(id);world.refreshPlayer();world.applyRefinedAssets();updateLabels();settle();
    // Compile the new world's shaders in the background, so the first frames after landing don't hitch.
    void compileAsyncSafe(world.renderer,world.scene,world.camera);
    const p=M.PLANETS[id];
    ship.land(()=>{showZone(id==='home'?'Clover Village':t(p.name));floating(`${p.icon} ${t(p.name)}`,world.position.x,world.position.z,'level',1);toast(id==='home'?'Home, sweet home!':t('Welcome to {planet}! Watch out for its creatures.',{planet:t(p.name)}),p.icon);
      if(typeof arrived==='object'&&arrived.cleansed)cleansedFx();if(homeQueued){homeQueued=false;if(state.planet!=='home')flyHome();}});
  }finally{if(state===arrivingState){arriving=false;setTimeout(()=>flash.classList.remove('show'),150);}else{homeQueued=false;flash.classList.remove('show');}}
}
function updateSpace(dt:number){
  if(!flight)return;
  const k=spaceKeys,input={turn:(k.has('d')||k.has('arrowright')?1:0)-(k.has('a')||k.has('arrowleft')?1:0),thrust:k.has('w')||k.has('arrowup')?1:0,brake:k.has('s')||k.has('arrowdown'),boost:k.has('shift')||k.has(' ')||boostHeld,
    aim:spacePointer?spaceView!.aimAt(spacePointer.x/innerWidth*2-1,-(spacePointer.y/innerHeight)*2+1):null};
  // The autopilot flight plays sped up (4x), so a chosen trip takes seconds.
  for(let remaining=dt*(flight.autopilot?4:1);remaining>0&&flight;){const step=Math.min(.025,remaining);remaining-=step;for(const event of flight.step(step,input))onSpaceEvent(event);}
  if(!flight)return;
  spaceView!.update(dt,flight,flight.discovered,state.level,viewWidth(),viewHeight());spaceView!.render(world.renderer);
  spaceView!.drawRadar($<HTMLCanvasElement>('#space-radar').getContext('2d')!,flight,flight.discovered,flight.time);
  $('#fuel-fill').style.width=`${flight.fuel}%`;$('#fuel-fill').classList.toggle('low',flight.fuel<20);$('#fuel-text').textContent=t(String(Math.round(flight.fuel)));
  $('#space-speed').textContent=t(String(Math.round(flight.speed*10)));$('#space-energy').textContent=t(String(state.energy));
  spaceHome.update(flight);$('#autopilot-skip').hidden=!flight.autopilot;$('#boost-button').hidden=!!flight.autopilot;const land=$('#land-button'),over=flight.autopilot?null:flight.over;land.hidden=!over||!!flight.landing;
  if(over&&!flight.landing){const p=M.PLANETS[over.id],locked=state.level<p.level;land.classList.toggle('locked',locked);$('#land-title').textContent=t(locked?`🔒 ${t(p.name)}`:'🛬 Land');$('#land-name').textContent=t(locked?`Needs level ${p.level}`:`${p.icon} ${t(p.name)}`);}
}
$('#world').addEventListener('pointerdown',event=>{if(!flight||arriving||spacePointer||event.button!==0)return;event.preventDefault();spacePointer={pointerId:event.pointerId,x:event.clientX,y:event.clientY};$('#world').setPointerCapture(event.pointerId);});
addEventListener('pointermove',event=>{if(flight&&spacePointer?.pointerId===event.pointerId)spacePointer={pointerId:event.pointerId,x:event.clientX,y:event.clientY};});
// Steering and Boost belong to their own fingers; releasing either must leave the other held.
for(const type of ['pointerup','pointercancel','lostpointercapture'] as const)addEventListener(type,event=>{if(spacePointer?.pointerId===event.pointerId)spacePointer=null;boostPointers.delete(event.pointerId);boostHeld=boostPointers.size>0;});
const boostButton=$('#boost-button');
boostButton.addEventListener('pointerdown',event=>{if(!flight||arriving||event.button!==0)return;event.stopPropagation();event.preventDefault();boostPointers.add(event.pointerId);boostHeld=true;boostButton.setPointerCapture(event.pointerId);});
app.addEventListener('click',async event=>{
  const button=(event.target as HTMLElement).closest<HTMLButtonElement>('button');if(!button||button.disabled||tapThrough(event,button))return;
  // A clicked HUD button gives up focus, so Space and other shortcuts cannot press it again.
  if((event as MouseEvent).detail>0&&button.closest('#hud,#world-labels'))button.blur();
  const action=button.dataset.action,id=button.dataset.item as M.ItemId,index=Number(button.dataset.index);if(action!=='reel')tone();
  // Any other menu action (another item, a tab, buying, equipping) ends the try-on first.
  if(tryingOn&&action!=='try-on')endTryOn();
  if(action!=='quick-eat-pick'&&action!=='quick-eat-choose')quickEatMenu(false);
  if(action?.startsWith('ctl-')&&controls.click(action,button))return;
  switch(action){
    case 'start':start();break;case 'discovery':planets();break;
    case 'color':await perform('settings',{color:button.dataset.color!});document.querySelectorAll<HTMLButtonElement>('.color-picker button').forEach(b=>{b.classList.toggle('selected',b===button);b.setAttribute('aria-pressed',String(b===button));});world.refreshPlayer();break;
    case 'forge-menu':forgeMenu(id);break;
    case 'craft-back':crafting();break;
    case 'forge':{button.disabled=true;const result=await perform<M.ForgeOutcome>('forge',{id});if(result){toast(result.success?t('Forged to +{level}!',{level:result.level}):'The forge attempt failed. Your weapon kept its level.',result.success?'✨':'🔨');tone(result.success?'rewardMedium':'pop');}forgeMenu(id);break;}
    case 'drop-item':{if(actionHandler)await perform('dropItem',{id,count:1});else if(M.looseQuantity(state,id)>0&&!M.isPenned(id)){change(()=>M.removeItem(state.bag,id));drops.spawn(id,1,world.position.x,world.position.z,{thrown:true,dir:world.facing});}inventory();break;}
    case 'close':closeDialog();break;case 'bag':bagMode='bag';inventory();break;case 'open-market':market();break;case 'inspect':if(id){const again=id===selectedItem;if(modal==='bag'&&isDoubleTap(id,again,performance.now())){$<HTMLButtonElement>('#dialog-body .tile-e:not(:disabled)')?.click();break;}if(!again)bagUi.card=false;selectedItem=id;inventory();}break;case 'bag-card':bagUi.card=!bagUi.card;inventory();if(bagUi.card)$<HTMLElement>('#bag-card .card-close')?.focus();break;case 'bag-card-close':bagUi.card=false;inventory();$<HTMLElement>('#dialog-body .item-cell.sel .tile-q')?.focus();break;case 'quests':if(button.id==='quest-summary'&&walkToQuest())break;quests();break;case 'map':map();break;case 'settings':settings();break;case 'keys-guide':keysGuide.toggle();updateHud();break;case 'trackers':trackerMode=$('.tracker-stack').classList.contains('folded')?'open':'fold';updateHud();break;case 'help':help();break;case 'news':inbox.open();break;
    case 'claim':if(await perform('claimQuest')){tone('quest');toast('A little milestone. A lovely reward!','🎁');if(modal)quests();}break;
    case 'plant':{const i=activePlot,opened=modal,root=world.root,taken=state.plots[i]?.crop;if(taken){toast(t('This bed already grows {crop}.',{crop:t(M.CROPS[taken].name)}),'🌱');refreshPlot();break;}if(await perform('plant',{index:i,id})&&world.root===root&&!visiting){keysGuide.planted();plantBurst(i);tone('pop');world.syncCrops();if(modal===opened&&activePlot===i)closeDialog();toast(`${t(M.CROPS[id as M.CropId].name)} planted. Let the sunshine do its thing.`,'🌱');}break;}
    case 'cook-everything':{let made=0;for(const id of M.pantryIds(state).filter(id=>M.ITEMS['cooked_'+id])){const n=M.pantry(state,id);if(n>0&&await perform('cook',{id,count:n}))made+=n;}if(made){tone('success');toast(t('Cooked {count} meals. Enjoy!',{count:made}),'🍲');}cooking();break;}
    // Open panels can be out of date: a helper may have used the last one meanwhile. Then the panel just catches up.
    case 'cook-one':case 'cook-all':if(M.pantry(state,id)<1){cooking();break;}if(await perform('cook',{id,count:action==='cook-all'?M.pantry(state,id):1})){tone('success');cooking();}break;
    // Reference: a fertilizer that ripens the crop closes the panel; one that only speeds it up refreshes it.
    case 'fertilize-manure':case 'fertilize':{const i=activePlot,opened=modal,root=world.root,generation=state.plots[i]?.generation;
      // The panel stays open while the crop ripens (refreshPlot leaves a ripe bed alone): nothing left to speed up.
      if(state.plots[i]?.crop&&M.cropProgress(state.plots[i])>=1){if(modal===opened)closeDialog();toast('Ready to harvest!','🌿');break;}
      if(await perform('fertilize',{index:i,id:action==='fertilize'?'spore':'manure'})&&world.root===root&&!visiting){world.syncCrops();const p=state.plots[i];if(!p?.crop||p.generation!==generation)break;const active=modal===opened&&activePlot===i;if(M.cropProgress(p)>=1){if(active)closeDialog();toast('Ready to harvest!','🌿');}else{if(active)plotDialog(i);toast('Your crop will be ready sooner.','🌿');}}break;}
    case 'expand':buyPlot();break;
    case 'helper':helperDialog();break;
    case 'helper-buy':{const r=await perform('buyHelper');if(r==='bought'){tone('coin');helperView.reset();toast('Bolt joins your garden! It will tend the beds by itself.','🤖');}else if(r==='energy')toast(`You need ${Helper.HELPER_COST} energy to hire Bolt.`,'ϟ');else if(r==='away')toast('Garden beds belong at home. Return to your garden first.','🏡');helperDialog();break;}
    case 'helper-pause':if(state.helper)await perform('setHelperPaused',{paused:!state.helper!.paused});helperDialog();break;
    case 'helper-seed':await perform('setHelperSeed',{id});helperDialog();break;
    case 'helper-all-beds':if(await perform('clearBedChoices')!==undefined&&state.helper&&state.helper.seed!=='same')toast(t('Bolt now plants {crop} in every bed.',{crop:t(M.CROPS[state.helper.seed].name)}),'🤖');helperDialog();break;
    case 'auto-plant':{if(visiting)break;await perform('setAutoPlant',{on:!autoPlantSwitch(state)});if(modal==='helper')helperDialog();else if(modal==='friend'&&button.dataset.kind)friendDialog(button.dataset.kind as FriendId);else refreshPlot();break;}
    case 'farm-helper':farmHelperDialog();break;
    case 'farm-helper-buy':await farmHelperSetting('buyFarmHelper');break;
    case 'farm-helper-pause':await farmHelperSetting('setFarmHelperPaused',{paused:!FarmHelper.helperOf(state).paused});break;
    case 'farm-helper-feed':await farmHelperSetting('setFarmHelperAutoFeed',{autoFeed:!FarmHelper.helperOf(state).autoFeed});break;
    case 'farm-restock-upgrade':await farmHelperSetting('upgradeFarmRestock');break;
    case 'farm-restock-toggle':await farmHelperSetting('setFarmRestock',{on:!Restock.restockOf(state)?.on});break;
    case 'farm-restock-keep':{const steps=Restock.RESTOCK_KEEP_STEPS,i=steps.indexOf((Restock.restockOf(state)?.keep??250) as typeof steps[number]);await farmHelperSetting('setFarmRestock',{keep:steps[(i+1)%steps.length]});break;}
    case 'confirm-place':confirmPlacement();break;
    case 'upgrade-bed':{const i=activePlot,cost=M.bedUpgradeCost(state,M.bedLevel(state.plots[i]));if(state.energy<cost){toast(`You need ${cost} energy to upgrade this bed.`,'ϟ');break;}if(await perform('upgradeBed',{index:i})){const level=M.bedLevel(state.plots[i]),p=M.bedPosition(state,i);world.syncCrops();world.fx?.burst({x:p.x,z:p.z},{n:14,color:['#ffd84d','#fff3a8'],glow:true,speed:2.5,up:4,y:.3});tone('success');toast(t('Bed upgraded to level {level}: −{percent}% grow time ({ratio}× harvests).',{level,percent:Math.round((1-1/M.bedSpeedUp(level))*100),ratio:M.bedSpeedUp(level)}),'⭐');plotDialog(i);}break;}
    case 'store-bed':{const i=activePlot;if(await perform('storeBed',{index:i})){closeDialog();world.dropPlotsFrom(i);tone('poof');toast('The bed is packed away. It is in your bag as a garden bed kit.','🎒');}break;}
    case 'shop-tab':shopTab=button.dataset.kind!;shop();break;
    case 'toggle-group':{const shut=IG.toggleFold(button.dataset.panel??'',button.dataset.group??''),section=button.closest('.item-group');button.setAttribute('aria-expanded',String(!shut));section?.classList.toggle('folded',shut);break;}
    case 'insight':openInsight();break;
    case 'goals':goals.open(state);break;case 'journal-tab':journalTab=button.dataset.kind as ProgressKind;quests();break;
    case 'journal-group':journalTab=groupTarget(journalBadges(state),button.dataset.group as JournalGroup);quests();break;
    case 'start-challenge':if(await perform('startChallenge',{kind:button.dataset.kind})){quests();toast('Quick challenge started!','⏱️');}break;
    case 'reroll-daily':await perform('rerollDaily',{index});quests();break;
    case 'progress-claim':if(await perform('claimProgress',{kind:button.dataset.kind,id:button.dataset.id})){tone('quest');toast('Reward collected.','🎁');}quests();break;
    case 'plant-all':{const empty=state.plots.map((p,i)=>p.crop?-1:i).filter(i=>i>=0);const count=await perform('plantAll',{id});if(count===undefined)break;empty.filter(i=>state.plots[i]?.crop).slice(0,12).forEach(i=>plantBurst(i));if(count){tone('pop');keysGuide.planted();}world.syncCrops();closeDialog();toast(`Planted ${count} garden beds.`,'🌱');break;}
    case 'harvest-all':{const ready=state.plots.map((p,i)=>p.crop&&M.cropProgress(p)>=1?[i,p.crop] as const:null).filter(Boolean) as (readonly [number,M.CropId])[];const count=await perform('harvestAll');if(count===undefined)break;ready.slice(0,12).forEach(([i,crop])=>harvestBurst(i,crop));world.syncCrops();closeDialog();toast(`Harvested ${typeof count==='number'?count:Array.isArray(count)?count.length:0} crops.`,'🌾');break;}
    case 'unequip':{if(await perform('unequip',{slot:button.dataset.slot})&&button.dataset.slot==='weapon')contextGear.holdFists(state);world.refreshPlayer();save();inventory();break;}
    case 'craft-tab':craftTab=button.dataset.kind!;crafting();break;
    case 'decorations':decorations();break;
    case 'decor-shop':shopTab='Decor';shop();break;
    case 'place-decor':beginPlacement(id);break;
    case 'cancel-decor':cancelPlacement();break;
    case 'rotate-decor':rotatePlacement();break;
    case 'remove-decor':if(await packDecor(button.dataset.id??''))decorations();break;
    case 'move-decor':beginMove({kind:'decor',uid:button.dataset.id??''});break;
    case 'turn-decor':await turnDecor(button.dataset.id??'');break;
    case 'move-bed':beginMove({kind:'bed',index:activePlot});break;
    case 'buy':if(id&&needsDuplicateConfirm(state,id)&&button.dataset.sure!=='1'){button.dataset.sure='1';button.classList.add('confirm-dup');button.textContent=t('Buy another? ϟ {price}',{price:(M.shopPrice(state,id)??0).toLocaleString()});button.title=t('You already own this. A spare can go to a helper.');break;}
      if(await perform('buy',{id})){
      // Gear goes straight onto the explorer, like picking up a fishing rod.
      if(M.ITEMS[id].slot&&!autoHeld(id)&&await perform('equip',{id}))equipFeedback(id);else{gainItem(id,1);tone('buy');}
      shop();}break;
    case 'equip':if(await perform('equip',button.dataset.slot?{id,slot:button.dataset.slot}:{id})){equipFeedback(id);if(modal==='shop')shop();else inventory();}break;
    case 'eat':await eatFood(id);inventory();break;
    case 'quick-eat':await quickEat();break;
    case 'quick-eat-pick':quickEatMenu($('#quick-eat-menu').hidden);break;
    case 'quick-eat-choose':quickEatChoice=id as FoodChoice;try{localStorage.setItem(QUICK_EAT_KEY,quickEatChoice);}catch{}quickEatMenu(false);updateQuickEat();break;
    case 'try-on':tryOn(id);break;
    case 'sell-one':case 'sell-all':{if(M.looseQuantity(state,id)<1){market();break;}const n=action==='sell-all'?M.looseQuantity(state,id):1;const value=await perform('sell',{id,count:n});if(value){tone('sell');toast(`Sold for ${value} energy. Thank you, neighbor!`,'ϟ');}market();break;}
    case 'cook-sell-produce':{const value=await perform<number>('cookSellProduce');if(value){tone('success');gainStat('energy',value);toast(t('Cooked and sold everything for {amount} energy.',{amount:value}),'🔥');}market();break;}
    case 'sell-produce':{const chest=produceLots(state).fromChest,value=await perform('sellProduce');if(value){tone('sell');gainStat('energy',value);toast(t('Sold all your produce for {amount} energy. Thank you, neighbor!',{amount:value})+(chest?' '+t('{count} from the chest',{count:chest})+'.':''),'ϟ');}market();break;}
    // A tap moves the whole stack, like the reference's chest (equipped gear stays in the backpack).
    case 'transfer':{const store=button.dataset.direction==='store',n=store?M.looseQuantity(state,id):state.chest[id]??0;if(n<1){storage();break;}await perform('transfer',{id,count:n,toChest:store});tone('click');storage();break;}
    case 'take-all':{const r=await perform<{count:number}>('takeChest');if(r?.count){tone('click');toast(t('Took {count} items from the chest.',{count:r.count}),'📦');}storage();break;}
    case 'upgrade':{const kind=button.dataset.kind as keyof typeof M.UPGRADES;if(await perform('upgrade',{kind})){upgradeFeedback(kind);upgrades();tone('success');}break;}
    case 'craft':if(await perform('craft',{index})){crafting();toast('Made with your own two hands. Check your backpack!','🔨');}break;
    case 'launch':launch();break;case 'space-home':flyHome();break;case 'land':case 'autopilot-skip':tryLanding();break;case 'fly-to':flyTo(button.dataset.kind as M.PlanetId);break;
    case 'harvest-bed':{const i=activePlot;closeDialog();harvestNearby(i);break;}
    case 'go':go(button.dataset.kind!);break;
    case 'shop-rod':shopTab=rodShopTab;shopFocus='rod';if(IG.isFolded('shop','tool'))IG.toggleFold('shop','tool');go('shop');break;
    case 'wild':{closeDialog();const destinations:Record<string,[number,number]>={forest:[-30,0],meadow:[0,30],swamp:[0,-30],canyon:[30,0]};const kind=button.dataset.kind??'forest',destination=destinations[kind]??[0,-30],armed=wildArmed?.kind===kind&&Date.now()<wildArmed.until,route=wildRoute(destination,armed);world.walkTo(route.x,route.z);if(route.inside){wildArmed=null;toast('Follow the path beyond the garden gate.','🍄');}else{wildArmed={kind,until:Date.now()+45000};toast(wildDanger(state.level)?'Wild creatures ahead, and they come in packs! Get ready at the village edge, then choose this place on the map again to walk in.':'You are at the edge of the wild. Choose this place on the map again to walk in.','⚠️');}break;}
    case 'return-home':if(state.planet!=='home')flyHome();else{endFishing();huntingPending=null;movement.clear();closeDialog();world.position.set(0,0,2.6);world.destination=null;world.route=[];world.selected=null;world.pondTap=null;updateHunting(0);toast('Home, sweet home.','🏡');}break;
    case 'interact':interactPrompted();break;case 'attack':if(!airOn()||(event as MouseEvent).detail===0){if(!useInstead(true))basicAttack();}break;/* with jumping on a pointer attacked as it went down (below), so that it can be held: this is the keyboard's press of the button */case 'jump':if(airOn()&&(event as MouseEvent).detail===0){jumpInput.down();jumpInput.up();}break;/* a pointer already jumped on the way down (below): this is the keyboard's press of the button */case 'skill':skill(index);break;
    case 'fish-again':fish(fishPond);break;
    case 'reel':if(fishGame){if(event.detail===0)fishGame.input.toggle();}else if(button.classList.contains('hunt'))void throwHarpoon();else if(button.classList.contains('cast'))fish(fishPond);break;
    case 'render-res':{const res=button.dataset.kind as ResolutionSetting;graphics.setResolution(res);world.applyGraphics(graphics.profile,graphics.ratio);await perform('settings',{settings:{renderRes:res}});settings();break;}
    case 'air-combat':airCombat=!airCombat;saveAirCombat((()=>{try{return localStorage;}catch{return null;}})(),airCombat);syncAirCombat();settings();updateHud();break;
    case 'space-key':spaceKey=button.dataset.kind==='attack'?'attack':'jump';airApplied=null;saveSpaceKey((()=>{try{return localStorage;}catch{return null;}})(),spaceKey);jumpInput.clear();settings();updateHud();break;
    case 'keyboard-layout':movement.clear();controls.presetChosen();await perform('settings',{settings:{keyboardLayout:button.dataset.kind}});movement.clear();settings();break;
    case 'move-pad':await perform('settings',{settings:{movePad:!joystickEnabled()}});applyMovePad();settings();break;
    case 'neighbours':setNeighboursOn(!neighboursOn());settings();break;
    case 'vibrate':await perform('settings',{settings:{vibrate:!audioOf(state.settings).vibrate}});settings();if(audioOf(state.settings).vibrate)vibrate(40);break;
    case 'difficulty':{const d=button.dataset.kind,from=M.difficultyOf(state);if(!M.isDifficulty(d)||d===from){settings();break;}
      // Raising is free; lowering asks first and works once an hour (difficulty.ts LOWER_COOLDOWN_MS).
      if(M.isLowering(from,d)){const wait=M.lowerReadyAt(state)-Date.now();if(wait>0){toast(t('You can lower the difficulty again in {hours} h.',{hours:Math.ceil(wait/3_600_000)}),'⏳');break;}
        if(!button.dataset.sure){openDialog('difficulty-confirm','Lower the difficulty?',`<p class="intro">${esc(t('Switch to {level}? You can lower the difficulty only once an hour; raising it is always free. Crops already planted keep their value.',{level:t(M.DIFFICULTY_LABEL[d])}))}</p><div class="button-row"><button class="soft-button" data-action="settings">${esc(t('Keep {level}',{level:t(M.DIFFICULTY_LABEL[from])}))}</button><button class="primary" data-action="difficulty" data-kind="${d}" data-sure="1">${esc(t('Lower to {level}',{level:t(M.DIFFICULTY_LABEL[d])}))}</button></div>`,'SETTINGS','⚖️');break;}}
      await perform('settings',{settings:{difficulty:d}});settings();break;}
    case 'tester-apply':await testerApply();break;case 'tester-shop':testerShop();break;
    case 'tester-craft':{const r=M.RECIPES[index];if(r&&testerDo(s=>Tester.testerCraft(s,index)))toast(t(M.ITEMS[r.result].name),M.ITEMS[r.result].icon);crafting();break;}
    case 'tester-cook':if(id&&testerDo(s=>Tester.testerCook(s,id)))toast(t(M.ITEMS[id].name),M.ITEMS[id].icon);cooking();break;
    case 'tester-forge':if(id&&testerDo(s=>Tester.testerForgeMax(s,id)))toast(t('Forged to +{level}!',{level:Tester.MAX_FORGE_LEVEL}),'✨');forgeMenu(id);break;
    case 'tester-buy':if(id&&testerDo(s=>Tester.testerBuy(s,id)))toast(t(M.ITEMS[id].name),M.ITEMS[id].icon);if(modal==='shop')shop();else testerShop();break;
    case 'tester-friend':if(id&&testerDo(s=>Tester.testerFriend(s,id as FriendId)))toast(t('{name} is home!',{name:t(FRIENDS[id as FriendId].name)}),'🏡');testerShop();break;
    case 'tester-planets':if(!button.dataset.sure){button.dataset.sure='1';button.textContent=t('Tap again to confirm');break;}if(testerDo(Tester.testerPlanets))toast(t('All planets unlocked'),'🪐');testerShop();break;
    case 'well-sleep':setColossusLid('asleep');toast(t('The lid thuds down. The canyon goes quiet and the sky clears.'),'🪨');wellDialog();break;
    case 'well-soothe':setColossusLid('soothed');toast(t('Cool spring water runs over the stones. The giant will be gentle today.'),'💧');wellDialog();break;
    case 'well-auto':setColossusLid('auto');toast(t('The lid looks after itself again: asleep below level {level}, soothed after.',{level:COLOSSUS_LEVEL}),'🌙');wellDialog();break;
    case 'well-wild':setColossusLid('wild');toast(t('You lift the lid. Far away, something heavy turns over.'),'🌋');wellDialog();break;
    case 'tester-exit':if(testerDo(Tester.exitTester)){toast(t('Tester mode is off. Your energy stays.'),'🧪');settings();}break;
    case 'tester-level':if(!button.dataset.sure){button.dataset.sure='1';button.textContent=t('Tap again to confirm');break;}if(testerDo(Tester.testerMaxLevel))world.refreshPlayer();testerShop();break;
    case 'pair-mode':await perform('settings',{settings:{pairManual:button.dataset.kind==='manual'}});pairButton();settings();break;
    case 'pair-swap':pairSwap(pair.hand==='main'?'side':'main',true);break;
    case 'equip-side':{const id=button.dataset.item!;if(await perform('equipSide',{id})){tone('success');world.refreshPlayer();pairButton();if(modal==='shop')shop();else inventory();}break;}
    case 'keep-bag':await perform('settings',{settings:{keepBagOnDeath:!M.keepsBag(state)}});settings();break;
    case 'place-beds':await perform('settings',{settings:{placeBeds:!state.settings.placeBeds}});settings();break;
    case 'collect-farm':collectFarm();break;
    case 'pen-menu':penDialog();break;
    case 'collect-animal':collectFarm(Number(button.dataset.id));break;
    case 'build-species-pen':if(await perform('buildSpeciesPen',{kind:button.dataset.kind})){tone('success');penDialog();}break;
    case 'buy-animal':buyAnimal(button.dataset.kind as M.AnimalKind);break;
    case 'feed-animal':{const choice=chosenFeed(state),target=M.farmOf(state).animals.find(a=>a.uid===Number(button.dataset.id));if(choice&&target&&!button.dataset.sure&&M.feedLoses(state,choice,target)){feedConfirm(choice,'feed-animal',button.dataset.id);break;}const crop=await perform('feedAnimal',{uid:Number(button.dataset.id),...(choice?{id:choice}:{})});if(crop){tone('pop');feedBurst(Number(button.dataset.id));toast(`Fed a ${t(M.ITEMS[crop].name).toLowerCase()}. It will be quicker now.`,M.ITEMS[crop].icon);}penDialog();break;}
    case 'feed-all':{const pick=chosenFeed(state);if(pick&&!button.dataset.sure&&M.farmOf(state).animals.some(a=>M.playerCanFeed(a)&&M.feedLoses(state,pick,a))){feedConfirm(pick,'feed-all');break;}const before=new Set(M.farmOf(state).animals.filter(a=>M.canFeed(a)).map(a=>a.uid)),choice=chosenFeed(state),n=await perform('feedAll',choice?{id:choice}:{});if(n){tone('pop');for(const uid of before){const animal=M.farmOf(state).animals.find(a=>a.uid===uid);if(animal&&!M.canFeed(animal))feedBurst(uid);}toast(t(n>1?'Fed {count} animals.':'Fed {count} animal.',{count:n}),'🥕');}penDialog();break;}
    case 'build-pen':buildPenAction();break;
    case 'expand-pen':{const cost=M.penExpandCost(state);if(cost!==null&&state.energy<cost){toast(t('You need {amount} energy to make the pen bigger.',{amount:cost}),'ϟ');break;} // one toast: the reason, before asking the rules
      if(await perform('expandPen')){tone('success');toast('The pen is bigger: room for 3 more chickens and 4 more cows.','🐔');}penDialog();break;}
    case 'friend-feed':{const id=button.dataset.kind as FriendId,f=state.friends?.find(f=>f.id===id);if(f&&await perform('setFriendAutoFeed',{id,autoFeed:!f.autoFeed}))friendDialog(id);break;}
    case 'restore-backup':restoreBackup(saveGuard,activeKey());break;
    case 'fullscreen':{void toggleFullscreen(message=>toast(message,'⛶')).then(()=>setTimeout(()=>{if(modal==='settings')settings();},250));break;}
    case 'title-profiles':toggleProfiles();break;
    // Install as app (install-app.ts): the browser's own dialog, or the Add to Home Screen steps on iPhone and iPad.
    case 'install-app':{const mode=installMode();if(mode==='ios')openDialog('install','Add Zoo Garden to your Home Screen',iosGuideHtml(t),'INSTALL AS APP','📲');else if(mode==='prompt'&&await promptInstall()==='accepted')toast(t('Zoo Garden is installed. Your offline adventure is ready anywhere.'),'📲');syncInstallButtons();break;}
    // Backpack +4 / chest +10 slots (storage-slots.ts).
    case 'expand-storage':{const kind=button.dataset.kind==='chest'?'chest':'bag',r=await perform<{size:number}>('expandStorage',{kind});if(r){tone('rewardSmall');toast(t(kind==='bag'?'Your backpack now has {size} slots.':'Your chest now has {size} slots.',{size:r.size}),kind==='bag'?'🎒':'📦');}if(modal==='chest')storage();else if(modal==='bag')inventory();break;}
    case 'profile':{const slot=Number(button.dataset.slot);if(slot!==activeSlot()&&setActiveSlot(slot))location.reload();break;}
    case 'friend-call':{const id=button.dataset.kind as FriendId;if(await perform('callFriend',{id}))friendDialog(id);break;}
    case 'helper-call':{if(await perform('callHelper'))helperDialog();break;}
    case 'friend-pause':{const id=button.dataset.kind as FriendId,f=state.friends?.find(f=>f.id===id);if(f&&await perform('setFriendPaused',{id,paused:!f.paused}))friendDialog(id);break;}
    case 'cook-dish':if(await perform('cookDish',{id})){tone('success');toast(`${t(M.ITEMS[id].name)} is ready. Enjoy!`,M.ITEMS[id].icon);cooking();}break;case 'camera-view':setCameraPitch(button.dataset.kind??'classic');saveCameraPitch();world.resize();settings();break;case 'graphics':graphics.choose(button.dataset.kind as QualitySetting);world.applyGraphics(graphics.profile,graphics.ratio);saveGraphics(graphics);await perform('settings',{settings:{lowGraphics:graphics.level==='low'}});settings();break;
    case 'zoom-in':case 'zoom-out':world.zoom=clampZoom(Math.round((world.zoom+(action==='zoom-in'?-ZOOM.button:ZOOM.button))*100)/100,'wheel');world.resize();$('#zoom-value').textContent=t(`${Math.round(world.zoom*100)}%`);break;
    case 'reset-confirm':openDialog('reset','Begin a brand-new story?',`<p class="intro">This replaces your ${persistence?'online account adventure':'offline adventure in this browser'}, including your garden, items, and levels.</p><div class="button-row"><button class="soft-button" data-action="settings">Keep my adventure</button><button class="primary danger-button" data-action="reset">Start fresh</button></div>`,'A FRESH START');break;
    case 'reset':{const offline=!actionHandler;if(!await perform('reset'))break;if(offline)neighbours.reset();state=structuredClone(state);world.state=state;rebuildHomePresentation('home');world.refreshPlayer();resetCombat();selectedItem=null;setGuideOff(false);save();closeDialog();if(welcomeCardsDue(state))welcomeCards.show();updateHud();toast('Every adventure starts with a little seed.','🌱');break;} // the new story's welcome cards at once, not on the next reload (Pepper comes with the first harvest)
  }
});
$('#dialog-layer').addEventListener('click',e=>{if(e.target===$('#dialog-layer'))closeDialog();});
$('#world').addEventListener('pointerdown',event=>{if(started&&!uiBlocked()){const e=event as PointerEvent;e.preventDefault();
  // A mouse button held on a creature (jumping on): the creature is chosen at once, and holding on unleashes a charged power strike once it stands in the strike's area.
  if(e.pointerType==='mouse'&&e.button===0&&airOn()&&!placement&&world.pickEntity(e.clientX,e.clientY)?.kind==='enemy'){world.pointer(e.clientX,e.clientY);worldHold=e.pointerId;attackHold.down('world');$('#world').setPointerCapture(e.pointerId);return;}
  gestures.down(e.pointerId,e.clientX,e.clientY);$('#world').setPointerCapture(e.pointerId);}});
$('#world').addEventListener('pointermove',event=>{const e=event as PointerEvent;gestures.move(e.pointerId,e.clientX,e.clientY);});
$('#world').addEventListener('wheel',event=>{if(uiBlocked())return;const e=event as WheelEvent;e.preventDefault();world.zoom=clampZoom(world.zoom+e.deltaY*ZOOM.wheelStep,'wheel');world.resize();},{passive:false});

$('#world').addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('keydown',event=>{
  const pressed=gameplayKey(event);if(!pressed)return;
  if(document.querySelector('dialog[open]'))return;
  const typing=(event.target as HTMLElement).matches('input,textarea,select')||(event.target as HTMLElement).isContentEditable;
  if(flight){if(typing)return;const key=pressed.toLowerCase();if(key===' '||key.startsWith('arrow'))event.preventDefault();if(!event.repeat&&['l','enter','f'].includes(key))tryLanding();else spaceKeys.add(key);return;}
  if(event.key==='Escape'){if(placement)cancelPlacement();else if(modal==='bag'&&bagUi.card){bagUi.card=false;inventory();$<HTMLElement>('#dialog-body .item-cell.sel .tile-q')?.focus();}else closeDialog();return;}
  // E in the bag: the selected tile's primary action (Equip / Use / Place); the world's E keys are off while a panel is open.
  if(modal==='bag'&&!typing&&!event.repeat&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&pressed.toLowerCase()==='e'&&selectedItem){const e=$<HTMLButtonElement>('#dialog-body .tile-e:not(:disabled)');if(e){event.preventDefault();e.click();return;}}if(placement&&event.key==='Enter'){confirmPlacement();return;}
  if(modal&&event.key==='Tab'){const controls=Array.from($('#dialog').querySelectorAll<HTMLElement>('button:not(:disabled),input,select,a,[tabindex="0"]'));const first=controls[0],last=controls[controls.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}return;}
  if(typing){if(pressed==='Enter'&&!started)start();return;}
  if(fishGame&&event.code==='Space'){event.preventDefault();fishGame.input.holdSpace();return;}
  if(!started||uiBlocked())return;
  if(event.key==='Tab'||event.code==='Tab'){if(sideGun(state)){event.preventDefault();if(!event.repeat)pairSwap(pair.hand==='main'?'side':'main',true);}return;}
  const direction=movementKey(pressed,state.settings.keyboardLayout);
  if(direction){event.preventDefault();movement.pressKey(direction,event.code||event.key);return;}
  // Custom PC keys (Settings > Controls > Keys, controls-keys.ts): a custom key reads below as its action's preset key; a preset key whose action moved away does nothing.
  const bound=controls.bindingKey(event),mapped=controls.translate(bound,event.code||'');if(!mapped)return;const keyIn=mapped.key===bound?pressed:mapped.key,codeIn=mapped.key===bound?event.code||'':mapped.code;
  // Space jumps (Settings can give it back to the basic attack; then Left Shift jumps). Holding it performs the extra jumps.
  const spaceAction=jumpKeyAction(codeIn,spaceKey,airOn());
  if(spaceAction==='jump'){event.preventDefault();if(!event.repeat){touchFight=false;jumpInput.down();}return;}
  if(event.repeat)return;
  const key=keyIn.toLowerCase(),bindings=keyboardBindings(state.settings.keyboardLayout),skillIndex=skillKeyIndex(key,state.settings.keyboardLayout,skillList().length);if(placement&&key==='r'){rotatePlacement();return;}if(key==='i')inventory();else if(key===bindings.journal)quests();else if(key==='m'){if(world.enemies.some(e=>e.hp>0&&aggro(e))){mapKeyHint();return;}map();}else if(key==='f'){fKey(event.code);}else if(handKey(key,airOn())==='eat')void quickEat();else if(handKey(key,airOn())==='attack')attackDown('key:'+event.code);else if(skillIndex>=0){event.preventDefault();skill(skillIndex);}else if(spaceAction==='attack'){event.preventDefault();attackDown('key:'+event.code);}
});
// The keyboard guide counts game keys to learn when to fold itself (hud-keys.ts).
window.addEventListener('keydown',event=>{if(started&&!uiBlocked()&&!event.repeat&&gameplayKey(event))keysGuide.used();});
document.addEventListener('keyup',e=>{const key=gameplayKey({...e,code:e.code,key:e.key});spaceKeys.delete(key.toLowerCase());movement.releaseKey(e.code||e.key);attackHold.up('key:'+e.code);if(e.code==='Space'||e.code==='ShiftLeft'||controls.jumpUp(e))jumpInput.up();if(fishGame&&e.code==='Space')fishGame.input.releaseSpace();});
document.addEventListener('pointerdown',e=>{if(e.button!==0)return;const target=(e.target as HTMLElement).closest<HTMLElement>('button');if(target?.dataset.move){e.preventDefault();movement.pressPointer(e.pointerId,target.dataset.move);target.setPointerCapture(e.pointerId);}
  // The Jump button acts as the finger lands (a click would wait for the release); holding it performs the extra jumps.
  if(target?.dataset.action==='jump'&&started&&!uiBlocked()&&airOn()){e.preventDefault();jumpPointers.add(e.pointerId);touchFight=e.pointerType==='touch';jumpInput.down();
    // The slide: this same finger may go on to the attack toe or a skill toe for the air move (jump-rules.ts SlideCombo).
    if(e.pointerType!=='mouse'){slideCombo.begin(e.pointerId);try{target.setPointerCapture(e.pointerId);}catch{/* already captured */}}}if(target?.id==='reel-button'&&fishGame&&fishGame.input.ready){e.preventDefault();fishGame.input.pressPointer(e.pointerId);target.setPointerCapture(e.pointerId);}
  // The Attack button acts as the finger (or the mouse) lands, and may be held: it keeps attacking, and a charged power strike goes off after HOLD.time (stepHold). A finger that slides off ends the hold.
  if(target?.dataset.action==='attack'&&started&&!uiBlocked()&&airOn()){e.preventDefault();if(!useInstead(true)){attackPointers.add(e.pointerId);attackDown('pointer:'+e.pointerId);try{target.setPointerCapture(e.pointerId);}catch{/* already captured */}}}}); // beside a usable thing a fresh press uses it (attack-intent.ts)
document.addEventListener('pointermove',e=>{if(attackPointers.has(e.pointerId)&&fightButtonAt(e.clientX,e.clientY)!=='attack'){attackPointers.delete(e.pointerId);attackHold.up('pointer:'+e.pointerId);}if(slideCombo.owns(e.pointerId))fireSlide(slideCombo.move(e.pointerId,fightButtonAt(e.clientX,e.clientY),performance.now()/1000));});
const releasePointer=(e:PointerEvent)=>{if(slideCombo.owns(e.pointerId)){if(e.type==='pointerup'){slideCombo.move(e.pointerId,fightButtonAt(e.clientX,e.clientY),-1);fireSlide(slideCombo.release(e.pointerId));}else if(e.type==='pointercancel')slideCombo.cancel();}if(attackPointers.delete(e.pointerId))attackHold.up('pointer:'+e.pointerId);if(worldHold===e.pointerId){worldHold=null;attackHold.up('world');}gestures.up(e.pointerId,e.type!=='pointerup');movement.releasePointer(e.pointerId);if(jumpPointers.delete(e.pointerId)&&!jumpPointers.size)jumpInput.up();fishGame?.input.releasePointer(e.pointerId);};
document.addEventListener('pointerup',releasePointer);document.addEventListener('pointercancel',releasePointer);document.addEventListener('lostpointercapture',releasePointer);
function clearHeldInput(){cancelLongPresses();cancelButtonTouches();jumpInput.clear();jumpPointers.clear();attackHold.clear();attackPointers.clear();worldHold=null;slideCombo.cancel();movement.clear();joystick.clear();fishGame?.input.clear();gestures.clear();spaceKeys.clear();spacePointer=null;boostPointers.clear();boostHeld=false;}
window.addEventListener('blur',()=>{clearHeldInput();save();});
window.addEventListener('pagehide', ()=>{clearHeldInput();save();});
window.addEventListener('mobile-game-interruption', ()=>{clearHeldInput();save();});window.addEventListener('beforeunload',save);document.addEventListener('visibilitychange',()=>{clearHeldInput();save();});
window.addEventListener('resize',clearHeldInput);window.addEventListener('orientationchange',clearHeldInput);
mountTouchButtons();
let previous=performance.now(),wasAirborne=false;
// A phone may suspend animation callbacks entirely. Neither a hidden callback nor the
// first frame after returning should spend that absence on flight, fishing or effects.
document.addEventListener('visibilitychange',()=>{previous=performance.now();graphics.sample(0,false);});
function frame(now:number){
  if(document.hidden){previous=now;graphics.sample(0,false);requestAnimationFrame(frame);return;}
  const frameMs=Math.max(0,now-previous);frameTime=frameTime*.9+frameMs*.1;const realDt=Math.min(1,frameMs/1000);previous=now;elapsed+=realDt;uiElapsed+=realDt;
  // HUD panel boxes are read at the top of the frame, while layout is still clean from the last one; read after
  // this frame's HUD writes they forced a synchronous layout eight times a second.
  if(flight&&!arriving){updateSpace(realDt);if(uiElapsed>.12){uiElapsed=0;updateHud();}if(elapsed>8){elapsed=0;save();}requestAnimationFrame(frame);return;}
  if(uiElapsed>.12&&started){measureHud();hudFresh=true;}
  ship.update(realDt,world.time);
  // Hit-stop (hit-stop.ts STOP): the rules get no time for exactly that long, while the effects, the shake (world.hold) and the floating text run on. Never in an online room.
  let dt=realDt;const fx=world.fx;if(fx&&fx.hitstop>0&&fx.posed){const hold=Math.min(realDt,fx.hitstop);fx.hitstop-=hold;if(!network.role){dt-=hold;world.hold(hold);}}
  // Simulate in small steps, then draw once. Movement remains consistent when a
  // browser throttles rendering, and collisions do not tunnel at a low frame rate. At most four steps
  // run per frame; a longer stall turns into slow motion rather than a spiral of ever longer frames.
  updateContextWeapon();joystick.update();
  for(const step of frameSteps(dt)){const active=started&&!uiBlocked()&&!document.hidden,combatActive=started&&!document.hidden&&(!uiBlocked()||!!network.role);combatTimers.advance(step,combatActive);stepFight(step,active,combatActive);combat.update(step,combatActive);world.movementLocked=combat.locksMovement;world.playerFlying=(combat.statuses.flight??0)>0;world.playerSpeedBonus=combat.speedBonus;world.playerStealth=(combat.statuses.stealth??0)>0;world.playerSizeScale=combat.visualScale;world.playerShield=combat.invulnerable;world.playerBat=(combat.statuses.bats??0)>0;gestures.update(step,active);world.update(step,active,false,started&&!document.hidden&&(active||!!network.role));{const pin=world.perfPin;if(pin){world.position.x=world.player.position.x=pin.x;world.position.z=world.player.position.z=pin.z;combatTimers.invulnerable=Math.max(combatTimers.invulnerable,.3);}}if(active)world.player.position.y+=combat.airborne;combatView.update(step,combat.projectiles,combatActive,combat.allies);skillFx.boulders.update(combatActive?step:0);skillFx.disguises.update(combatActive?step:0);if(started&&!document.hidden&&!actionHandler)M.tickEffects(state,step);if(fishGame&&!document.hidden)updateFishing(step);}
  // Landing from the ground slam squashes the explorer and jolts the camera.
  const airborne=combat.airborne>0;if(wasAirborne&&!airborne){world.landT=.25;slamImpact();}wasAirborne=airborne;
  // The explorer's pose follows the weapon, skills, fishing line and hit invulnerability.
  const weaponKind=M.weaponStats(state).kind;world.weaponKind=state.gear.weapon&&M.ITEMS[state.gear.weapon]?.weapon?.kind==='rod'?'rod':weaponKind;world.pose=combat.pose;world.invulnerable=!world.perfPin&&combatTimers.invulnerable>0;world.fishTension=fishGame?.simulation.tension??0;
  questWalk.update(dt);autoAttack(weaponKind);
  updateHunting(dt);updateGuardian(dt);
  pondSplash.update(dt);villageFun.update(dt);breakables.update(dt);fishingView.update(dt,world.time,fishGame||fishingView.active?tipPosition():rodTip,world.interior?FAR_AWAY:world.position,fishGame?.simulation??null);
  skillFx.update(dt);world.gazeAngle=skillFx.gazeAngle(world.player);
  if(!fishGame&&!$('#reel-button').hidden&&!$('#reel-button').classList.contains('hunt')&&(performance.now()>recastUntil||world.moving))showReel(false);
  // Resizing the WebGL canvas clears its drawing buffer. Apply automatic quality changes
  // before drawing, so the browser never presents an empty frame during a quality transition.
  const graphicsChange=graphics.sample(realDt,started&&!document.hidden&&!uiBlocked()&&performance.now()>settledAt);if(graphicsChange)world.applyGraphics(graphics.profile,graphics.ratio);if(graphics.takeSave())saveGraphics(graphics);
  world.render();positionLabels();minimap.frame(realDt);fx?.updateText(realDt,viewWidth(),viewHeight());
  for(const listener of frameListeners)listener(dt);
  if(uiElapsed>.12){uiElapsed=0;world.syncCrops();updateHud();updateLabels();if(modal==='plot'||modal==='plant'){const p=state.plots[activePlot],seen=p?`${activePlot}|${p.crop??''}|${p.generation??''}|${state.plots.filter(q=>!q.crop).length}|${autoPlantRow(state,activePlot)}`:'';if(plotSeen&&seen&&seen!==plotSeen)refreshPlot();plotSeen=seen;}else plotSeen='';if(modal==='plot'){const p=state.plots[activePlot];if(p?.crop&&$('#grow-fill')){$('#grow-fill').style.width=`${M.cropProgress(p)*100}%`;$('#grow-time').textContent=t(growText(p));ripeHarvestButton(p);}}if(modal==='pen'){if(penSignature(state)!==penShown)penDialog();else tickPen($('#dialog-body'),state);}
    // Helpers keep working while the market, chest or kitchen is open: redraw it when the bag or chest changes, so no row offers what is gone.
    if(modal==='sell'||modal==='chest'||modal==='cook'){const k=stockKey();if(stockShown&&k!==stockShown){if(modal==='sell')market();else if(modal==='chest')storage();else cooking();}stockShown=k;}else stockShown='';}
  if(elapsed>8){elapsed=0;if(started)save();}requestAnimationFrame(frame);
}
requestAnimationFrame(frame);


function refreshDocumentLanguage(){
  document.title=t('Zoo Garden — A little world of adventure');
  document.querySelector('meta[name="description"]')?.setAttribute('content',t('A cozy little 3D world. Plant a garden, catch fish, battle monsters, and explore new planets.'));
}
refreshDocumentLanguage();
app.addEventListener('change',event=>{const input=event.target;if(input instanceof HTMLSelectElement&&input.hasAttribute('data-language'))void switchLanguage(input.value==='vi'?'vi':'en');if(input instanceof HTMLSelectElement&&input.hasAttribute('data-feed-choice'))feedChoice.id=input.value;});
onLanguageChange(()=>{
  refreshStaticLanguage();refreshWorldLanguage();refreshDocumentLanguage();
  app.querySelectorAll<HTMLSelectElement>('[data-language]').forEach(input=>{input.value=getLanguage();});
  updateHud();updateLabels();minimap.invalidate();
  if(started)showZone(world.lastZone||t(M.PLANETS[state.planet].name));
  if(modal==='settings'){settings();$<HTMLSelectElement>('#language-settings').focus({preventScroll:true});}
  else if(modal==='bag')inventory();else if(modal==='quests')quests();else if(modal==='insight')insight?.refresh();else if(modal==='shop')shop();else if(modal==='sell')market();else if(modal==='chest')storage();else if(modal==='upgrade')upgrades();else if(modal==='cook')cooking();else if(modal==='craft')crafting();else if(modal==='forge')forgeMenu();else if(modal==='decor')decorations();else if(modal==='map')map();else if(modal==='travel')planets();else if(modal==='help')help();else if(modal==='pen')penDialog();else if(modal==='helper')helperDialog();else if(modal==='farm-helper')farmHelperDialog();
});
initOnline(gameBridge);
publishHudIcons();initHudLayout();
const neighbours=initBots(gameBridge);if(import.meta.env.DEV||import.meta.env.VITE_PERF_HOOK)Object.assign(window,{__bots:neighbours});
// The optional modes (the Vault, Flag Rush, Rescue Call, the daily Colossus, the leaderboard and the news board) are one lazy chunk
// (modes.ts): fetched at idle shortly after the title is up (Play never waits for it and does not start it: mounting is a long task) and by a tap on their own HUD buttons, and
// mounted exactly as they used to be at start-up (the portals stand 25 m or more from the start, so they are in place before anyone can walk to one).
function loadModes():Promise<void>{
  return modesLoading??=import('./modes.ts').then(m=>{modes=m;mountModes(m);},error=>{modesLoading=null;throw error;});
}
function mountModes(m:typeof import('./modes.ts')){
spaceView=new m.SpaceView($('#space-labels'),spaceKit);
// The craft room's upgrade bench (upgrade-bench.ts): gear levels and skill levels, both run through actions.ts.
bench=m.initUpgradeBench({state:()=>state,perform:(type,payload)=>perform(type,payload) as never,openDialog,modal:()=>modal,toast,tone:kind=>tone(kind as Parameters<typeof tone>[0]),ui:()=>({art,chips:materialChips,skills:[...ownSkills(M.weaponStats({...state,gear:{...state.gear,disguise:undefined}}).special??'fist'),...(airOn()?[CHAIN_SKILL]:[])],moves:airOn(),jump:airOn(),disguised:!!state.gear.disguise,weaponKind:M.weaponStats({...state,gear:{...state.gear,disguise:undefined}}).kind})});
// The daily world boss (colossus.ts): offline it runs here on the local clock, online it mirrors the server's.
colossus=new m.ColossusEvent({world,state:()=>state,online:()=>!!actionHandler,playing:()=>started&&!visiting&&!flight,
  defence:()=>M.activeStats(state).defense+combat.defenseBonus+(combat.statuses.armor>0?80:0),hurt:(amount,cls)=>world.onDamage(amount,'melee',COLOSSUS_ID,cls),
  change,toast,news:(title,text)=>inbox.announce({kind:'other',icon:'🌋',title,text,open:'map'}),floating:(text,x,z,style)=>floating(text,x,z,style),gain:(kind,n)=>gainStat(kind,n),spawnLoot:(loot,x,z)=>drops.spawnLoot(loot,x,z),tone:kind=>tone(kind as Parameters<typeof tone>[0]),hud:$('#hud')});
if(new URLSearchParams(location.search).get('colossus')==='1')colossus.start();
const ranking=m.initRanking(gameBridge);rankingApi=ranking;rankingTapOff?.(); // the 🏆 leaderboard (ranking.ts)
// The 📰 news board (news-board.ts) lives in the leaderboard dialog's News section: its unread count shows on the Ranking button, and it opens there once for new updates.
newsApi=m.initNewsBoard({host:ranking.news,autoOpen:()=>inbox.popups,onUnread:(_n,newest)=>{if(!state.inbox?.some(e=>e.title==='New game updates'&&e.params?.update===newest))inbox.announce({kind:'other',icon:'📰',title:'New game updates',text:'See what is new in Zoo Garden.',params:{update:newest},open:'ranking'});},idle:()=>started&&!modal&&!uiBlocked(),freshSave:()=>!!state.firstRun&&state.level<CALM_UNTIL_LEVEL,url:`${import.meta.env.BASE_URL}news.json`});
// The Delvers' Vault (dungeon.ts): the keeper and circle by the south gate, the five-room co-op dungeon.
dungeonApi=m.initDungeon({world,state:()=>state,started:()=>started,blocked:uiBlocked,visiting:()=>!!visiting,online:()=>!!actionHandler,
  perform:(type,payload,quiet=false)=>perform(type,payload,{quiet}),toast,tone:kind=>tone(kind as Sound),openDialog,closeDialog,
  neighbours:()=>({cast:neighbours.cast.map(d=>({id:d.id,name:d.name,level:d.level,color:d.color,gear:d.gear as Record<string,string|undefined>,pets:d.pets})),isFriend:id=>Object.hasOwn(neighbours.store().friends,id)}),
  attack:()=>M.attack(state),maxHp:()=>M.maxHp(state),hitEnemy:(e,amount)=>hit(e,amount,0,{amount,critical:false,stun:0,lift:0,knock:0,direction:{x:0,z:0},helper:true}),petTarget:from=>combat.petTarget(from) as Enemy|undefined,updateHud,save,onFrame:listener=>{frameListeners.add(listener);}});
dungeonApi.setSender(dungeonSender);
if(import.meta.env.DEV||import.meta.env.VITE_PERF_HOOK)Object.assign(window,{__vault:dungeonApi});
// The Multiworld Gate (ctf.ts): Gatekeeper Orrin by the south gate and Flag Rush against an AI team.
ctfApi=m.initCtf({world,state:()=>state,started:()=>started,blocked:uiBlocked,visiting:()=>!!visiting,online:()=>!!actionHandler,
  perform:(type,payload,quiet=false)=>perform(type,payload,{quiet}),toast,tone:kind=>tone(kind as Sound),openDialog,closeDialog,
  neighbours:()=>({cast:neighbours.cast.map(d=>({id:d.id,name:d.name,level:d.level,color:d.color,gear:d.gear as Record<string,string|undefined>,pets:d.pets}))}),
  attack:()=>M.attack(state),maxHp:()=>M.maxHp(state),updateHud,refreshPlayer:()=>world.refreshPlayer(),onFrame:listener=>{frameListeners.add(listener);}});
if(import.meta.env.DEV||import.meta.env.VITE_PERF_HOOK)Object.assign(window,{__ctf:ctfApi});
// Rescue Call (rescue.ts): SOS calls, the portal by the south square and Hold the Line tower defence with the squad.
rescueApi=m.initRescue({world,state:()=>state,started:()=>started,blocked:uiBlocked,visiting:()=>!!visiting,online:()=>!!actionHandler,
  perform:(type,payload,quiet=false)=>perform(type,payload,{quiet}),toast,tone:kind=>tone(kind as Sound),openDialog,closeDialog,
  neighbours:()=>neighboursOn()?({cast:neighbours.cast.map(d=>({id:d.id,name:d.name,level:d.level,color:d.color,gear:d.gear as Record<string,string|undefined>}))}):null,
  attack:()=>M.attack(state),maxHp:()=>M.maxHp(state),updateHud,refreshPlayer:()=>world.refreshPlayer(),onFrame:listener=>{frameListeners.add(listener);},combatTimers,skillDurations});
if(import.meta.env.DEV||import.meta.env.VITE_PERF_HOOK)Object.assign(window,{__rescue:rescueApi});
}
{
  const prefetchModes=()=>{if(!modes)void loadModes().catch(()=>{/* Offline and uncached: Play and the next tap try again. */});};
  if(import.meta.env.DEV||import.meta.env.VITE_PERF_HOOK)prefetchModes(); // the dev hooks (window.__vault, __ctf, __rescue, __zoo.colossus) exist as soon as the page does
  else{const ask=()=>{if(!started)setTimeout(ask,1000);else if(typeof requestIdleCallback==='function')requestIdleCallback(prefetchModes,{timeout:4000});else prefetchModes();};setTimeout(ask,2000);} // not before Start: nothing on the title needs them
  addEventListener('online',prefetchModes);
  // A tap on the leaderboard button before its chunk has arrived waits for it (the module binds its own click handler on mount).
  const rankingTap=()=>{if(!modes)void loadModes().then(()=>rankingApi?.open()).catch(()=>{});};
  $('#hud [data-action="ranking"]')?.addEventListener('click',rankingTap);
  rankingTapOff=()=>$('#hud [data-action="ranking"]')?.removeEventListener('click',rankingTap);
}
initPlatform(message=>toast(message));
// Development builds expose the game to browser tests; production builds leave this out.
/** What the feature modules get from this file; features.ts makes their services of it (game-services.ts). */
const serviceHost:ServiceHost={world,state:()=>state,perform,toast,tone,audio:sfx.graph,openDialog,closeDialog,modal:()=>modal,onFrame:gameBridge.onFrame,slot:activeSlot,touch:isTouch,quality:()=>graphics.level,vibrate,health:()=>state.hp/M.maxHp(state),connect,showZone,t,story:{rules:{gainXp:M.gainXp,xpNeeded:M.xpNeeded,upgradeCost:M.upgradeCost,stowItem:M.stowItem,pantry:M.pantry,usePantry:M.usePantry,bedPosition:M.bedPosition,cropProgress:M.cropProgress,CROPS:M.CROPS,ITEMS:M.ITEMS,PLANETS:M.PLANETS},mini,change,solo:()=>!actionHandler&&!persistence,free:freeNow,saveKey:activeKey,bubble:(who,text,at,edge=true)=>helperChat.say(who,text,at,4.5,edge),note:n=>void inbox.announce({kind:'quest',...n}),face:f=>heroKit.ready&&friendSignature(f).endsWith('1')?portraitShot(()=>friendModel(f)):'',shot:portraitShot},home:{KIT_FILES,homeMap,placesKit,landKit,ownGround,toonMaterial,ramp:TOON_RAMP,warmPlaces,GUARDIANS,DUSK_SKY,outlineMaterial,groundKeep,skyTexture,drawTerrain,drawWays,mapPoint,MAP_PX,mapShade,emberKit,lightHand}};
if(import.meta.env.DEV||import.meta.env.VITE_PERF_HOOK)Object.assign(window,{__zoo:{get services(){return services;},inbox,controls,gainFeed,gainDemo:()=>gainFeed.demo(),surgeView,questWalk,get welcomeBack(){return welcomeBack;},pinHero:(spot:{x:number;z:number}|null)=>{world.perfPin=spot;},newsDemo:()=>{const before=state.level;state.level=Math.max(before+1,4);levelCheck(before);updateHud();},breakables,flags:perfFlags,matrixStats,updateSceneMatrices,world,get colossus(){return colossus;},get ranking(){return rankingApi;},get news(){return newsApi;},get insight(){return insight;},loadInsight,openInsight,panel:(type:string)=>{if(type==='wardrobe'){bagMode='wardrobe';inventory();}else({news:inbox.open,bag:inventory,shop,upgrade:upgrades,looks:()=>lookShop.open(),sell:market,travel:planets,map,quests,settings,help,craft:crafting,cook:cooking,chest:storage} as Record<string,()=>void>)[type]?.();},house,get bench(){return bench;},combat,resetCombat,skill,airSwing,skillList,fight:{powerCharge,powerStrike,streak,attackHold,attackDown,get charge(){return attackCharge;},get counter(){return counterView;},get on(){return airOn();},set on(v:boolean){airCombat=v;syncAirCombat();},jumpInput,comboMeter,slideCombo,get touch(){return touchFight;},set touch(v:boolean){touchFight=v;},get pending(){return pendingPress;},tryJump,basicAttack,startDive,jumpBlock,get spaceKey(){return spaceKey;},get sure(){return sureLeft;}},challenges,keysGuide,startChallenge:(type:string)=>perform('startChallenge',{kind:type}),get cooldowns(){return cooldowns;},get airCooldowns(){return airCooldowns;},lookShop,drops,crew,fishingView,pondSplash,huntingView,guardianView,helperView,farmHelperView,get fishGame(){return fishGame;},get state(){return state;},planets,launch,flyHome,get flight(){return flight;},get spaceView(){return spaceView;},toast,showZone,dialogs:{shop,market,inventory,settings,quests,help,map,upgrades,crafting,decorations,storage,cooking,forgeMenu,testerShop}}});
