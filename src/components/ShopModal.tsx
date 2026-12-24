import { Check, Coins, Sparkles, X } from 'lucide-react';
import { useState } from 'react';
import { OUTFIT_ITEMS, WEAPON_SKIN_ITEMS } from '../game/catalog';
import { purchaseOutfit, purchaseWeaponSkin } from '../game/mazeLogic';
import { PlayerProfile } from '../game/types';
import { gameAudio } from '../game/audio';
import { SpritePreview } from './SpritePreview';

interface ShopModalProps {
  profile: PlayerProfile;
  onChange: (next: PlayerProfile) => void;
  onClose: () => void;
}

type ShopTab = 'outfit' | 'limited' | 'weapon';

export function ShopModal({ profile, onChange, onClose }: ShopModalProps) {
  const [tab, setTab] = useState<ShopTab>('outfit');
  const [feedback, setFeedback] = useState<string | null>(null);

  const showNote = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 2200);
  };

  const handleOutfitClick = (outfitId: string) => {
    gameAudio.unlock();
    if (profile.ownedOutfits.includes(outfitId)) {
      onChange({ ...profile, equippedOutfit: outfitId });
      showNote('สวมใส่ชุดเรียบร้อย!');
      return;
    }
    const res = purchaseOutfit(profile, outfitId);
    if (res.ok) {
      gameAudio.playShopBuy();
      onChange(res.profile);
      showNote('ซื้อและสวมใส่ชุดสำเร็จ!');
    } else if (res.reason === 'insufficient_coins') {
      showNote('เหรียญทองไม่เพียงพอ ลองลุยด่านเพื่อเก็บเงินเพิ่มนะ');
    }
  };

  const handleWeaponClick = (weaponId: string) => {
    gameAudio.unlock();
    if (profile.ownedWeaponSkins.includes(weaponId)) {
      onChange({ ...profile, equippedWeaponSkin: weaponId });
      showNote('สวมใส่สกินอาวุธเรียบร้อย!');
      return;
    }
    const res = purchaseWeaponSkin(profile, weaponId);
    if (res.ok) {
      gameAudio.playShopBuy();
      onChange(res.profile);
      showNote('ซื้อและสวมใส่สกินอาวุธสำเร็จ!');
    } else if (res.reason === 'insufficient_coins') {
      showNote('เหรียญทองไม่เพียงพอ');
    }
  };

  const outfitsToShow = OUTFIT_ITEMS.filter((o) =>
    tab === 'limited' ? o.category === 'limited' : o.category === 'outfit'
  );

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="ร้านค้าชุดและสกินอาวุธ"
    >
      <div className="rpg-panel-warm w-full max-w-5xl max-h-[92vh] flex flex-col rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#6e5435]">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-[#ffd257]" />
            <h2 className="font-display font-bold text-xl text-[#ffe399]">ร้านค้าพรีเมี่ยม &amp; สกินอาวุธ</h2>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#18140f] border border-[#8a6d3f] text-[#ffe078] font-mono-num font-bold text-sm">
              <Coins className="w-4 h-4 text-[#ffca3a]" />
              <span>{profile.coins.toLocaleString()} G</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิดร้านค้า"
              className="rpg-btn-secondary w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="flex items-center gap-2 px-5 pt-3 pb-2 border-b border-[#473724] bg-[#1a1611]">
          {(
            [
              { id: 'outfit', label: 'ชุดเอฟเฟควิบวับ' },
              { id: 'limited', label: 'ลิมิเต็ท 4 ประเทศ' },
              { id: 'weapon', label: 'สกินอาวุธ' },
            ] as Array<{ id: ShopTab; label: string }>
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`px-4 py-1.5 rounded-lg text-sm font-semibold cursor-pointer transition-colors whitespace-nowrap ${
                tab === t.id
                  ? 'bg-[#cf922f] text-[#1f1305]'
                  : 'bg-[#2a2219] text-[#decba7] hover:bg-[#3a2f23]'
              }`}
            >
              {t.label}
            </button>
          ))}

          {feedback && (
            <span className="ml-auto text-xs font-medium text-[#ffe38a] hidden sm:inline">
              {feedback}
            </span>
          )}
        </div>

        {/* Shop Item Grid with Live Animated Previews */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-5">
          {tab !== 'weapon' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {outfitsToShow.map((item) => {
                const owned = profile.ownedOutfits.includes(item.id);
                const equipped = profile.equippedOutfit === item.id;
                const isPremium = item.effect !== 'none';

                return (
                  <div
                    key={item.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between transition-colors ${
                      isPremium ? 'shimmer-card-effect' : ''
                    } ${
                      equipped
                        ? 'bg-[#332719] border-[#ffd257]'
                        : 'bg-[#1a1612] border-[#59442d] hover:border-[#b0864a]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-bold text-sm text-[#fff3cf] leading-snug">{item.nameTh}</h3>
                        {item.rarity === 'limited' && (
                          <span className="text-[11px] font-semibold text-[#ff9ec0] shrink-0">
                            Limited
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#bfa982] min-h-[2.25rem]">{item.descTh}</p>

                      {/* Live Sprite Preview wearing this exact outfit! */}
                      <div
                        className="my-2.5 rounded-lg border border-[#3d3020] flex items-center justify-center"
                        style={{
                          background: `radial-gradient(circle at 50% 62%, ${item.primaryColor}40 0%, #120f0c 78%)`,
                        }}
                      >
                        <SpritePreview
                          width={132}
                          height={120}
                          scale={2.0}
                          gender={profile.gender}
                          skinColor={profile.skinColor}
                          hairColor={profile.hairColor}
                          classId={profile.classId}
                          outfitId={item.id}
                          weaponSkinId={profile.equippedWeaponSkin}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOutfitClick(item.id)}
                      className={`w-full py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                        equipped
                          ? 'bg-[#2f5e42] text-[#d6ffe6] border border-[#6ad696]'
                          : owned
                            ? 'rpg-btn-secondary'
                            : 'rpg-btn-primary'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>สวมใส่อยู่</span>
                        </>
                      ) : owned ? (
                        <span>สวมใส่</span>
                      ) : (
                        <>
                          <Coins className="w-4 h-4" />
                          <span className="font-mono-num">{item.price} G</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {WEAPON_SKIN_ITEMS.map((wp) => {
                const owned = profile.ownedWeaponSkins.includes(wp.id);
                const equipped = profile.equippedWeaponSkin === wp.id;
                const isPremium = wp.effect !== 'none';

                return (
                  <div
                    key={wp.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between transition-colors ${
                      isPremium ? 'shimmer-card-effect' : ''
                    } ${
                      equipped
                        ? 'bg-[#332719] border-[#ffd257]'
                        : 'bg-[#1a1612] border-[#59442d] hover:border-[#b0864a]'
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-1">
                        <h3 className="font-bold text-sm text-[#fff3cf]">{wp.nameTh}</h3>
                        {wp.bonusDamagePct > 0 && (
                          <span className="text-[11px] font-mono-num font-bold text-[#ffd466] shrink-0">
                            +{wp.bonusDamagePct}% ATK
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#bfa982] min-h-[2.25rem]">{wp.descTh}</p>

                      <div
                        className="my-2.5 rounded-lg border border-[#3d3020] flex items-center justify-center"
                        style={{
                          background: `radial-gradient(circle at 50% 60%, ${wp.bladeColor}42 0%, #120f0c 78%)`,
                        }}
                      >
                        <SpritePreview
                          width={132}
                          height={120}
                          scale={2.05}
                          gender={profile.gender}
                          skinColor={profile.skinColor}
                          hairColor={profile.hairColor}
                          classId={profile.classId}
                          outfitId={profile.equippedOutfit}
                          weaponSkinId={wp.id}
                          dir="right"
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleWeaponClick(wp.id)}
                      className={`w-full py-2 rounded-lg text-sm font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                        equipped
                          ? 'bg-[#2f5e42] text-[#d6ffe6] border border-[#6ad696]'
                          : owned
                            ? 'rpg-btn-secondary'
                            : 'rpg-btn-primary'
                      }`}
                    >
                      {equipped ? (
                        <>
                          <Check className="w-4 h-4" />
                          <span>ใช้งานอยู่</span>
                        </>
                      ) : owned ? (
                        <span>เลือกใช้</span>
                      ) : (
                        <>
                          <Coins className="w-4 h-4" />
                          <span className="font-mono-num">{wp.price} G</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
