import { Shield, Sword, X } from 'lucide-react';
import { CLASS_DEFS, HAIR_COLOR_PRESETS, SKIN_TONE_PRESETS } from '../game/catalog';
import { ClassId, Direction, Gender, PlayerProfile } from '../game/types';
import { useState } from 'react';
import { SpritePreview } from './SpritePreview';

interface CharacterModalProps {
  profile: PlayerProfile;
  onChange: (next: PlayerProfile) => void;
  onClose: () => void;
}

const CLASS_ORDER: ClassId[] = ['swordsman', 'archer', 'mage', 'assassin'];

export function CharacterModal({ profile, onChange, onClose }: CharacterModalProps) {
  const [previewDir, setPreviewDir] = useState<Direction>('down');
  const activeClass = CLASS_DEFS[profile.classId];

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="ปรับแต่งตัวละคร"
    >
      <div className="rpg-panel-warm w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#6e5435]">
          <h2 className="font-display font-bold text-xl text-[#ffe399]">ปรับแต่งตัวละคร &amp; อาชีพ</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิดหน้าตัวละคร"
            className="rpg-btn-secondary w-9 h-9 rounded-lg flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto rpg-scroll p-5 grid grid-cols-1 md:grid-cols-12 gap-5">
          {/* Left: Live Hero Preview */}
          <div className="md:col-span-5 flex flex-col items-center justify-between rounded-xl bg-[#181410] border border-[#59442d] p-4">
            <div className="text-center">
              <div className="text-lg font-bold text-[#fff3cf]">{profile.name || 'นักล่าเขาวงกต'}</div>
              <div className="text-xs text-[#cbb58a] mt-0.5">
                {activeClass.nameTh} · {activeClass.weaponNameTh}
              </div>
            </div>

            <div className="my-2 relative flex items-center justify-center">
              <div
                className="absolute inset-0 rounded-full opacity-35"
                style={{
                  background: `radial-gradient(circle, ${activeClass.accentColor} 0%, rgba(0,0,0,0) 70%)`,
                }}
              />
              <SpritePreview
                width={170}
                height={170}
                scale={2.6}
                gender={profile.gender}
                skinColor={profile.skinColor}
                hairColor={profile.hairColor}
                classId={profile.classId}
                outfitId={profile.equippedOutfit}
                weaponSkinId={profile.equippedWeaponSkin}
                dir={previewDir}
                moving={true}
              />
            </div>

            {/* Rotate Direction Controls */}
            <div className="flex items-center gap-1.5">
              {(['down', 'left', 'right', 'up'] as Direction[]).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setPreviewDir(d)}
                  className={`px-3 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                    previewDir === d
                      ? 'bg-[#d99e32] text-[#1f1305]'
                      : 'bg-[#2b231b] text-[#e0cda8] hover:bg-[#3d3126]'
                  }`}
                >
                  {d === 'down' ? 'หน้า' : d === 'up' ? 'หลัง' : d === 'left' ? 'ซ้าย' : 'ขวา'}
                </button>
              ))}
            </div>

            {/* Quick Class Stats */}
            <div className="w-full mt-4 pt-3 border-t border-[#423322] grid grid-cols-3 gap-2 text-center text-xs">
              <div>
                <div className="text-[#9e8e70]">พลังชีวิต</div>
                <div className="font-mono-num font-bold text-[#ff8a8a] text-sm">{activeClass.maxHp}</div>
              </div>
              <div>
                <div className="text-[#9e8e70]">ค่าแรง SP</div>
                <div className="font-mono-num font-bold text-[#ffd266] text-sm">{activeClass.maxSp}</div>
              </div>
              <div>
                <div className="text-[#9e8e70]">ดาเมจ</div>
                <div className="font-mono-num font-bold text-[#9ef0ff] text-sm">{activeClass.attackDamage}</div>
              </div>
            </div>
          </div>

          {/* Right: Customization Form */}
          <div className="md:col-span-7 flex flex-col gap-4">
            {/* Name & Gender */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hero-name-input" className="block text-xs font-medium text-[#d6c29c] mb-1.5">
                  ชื่อตัวละคร
                </label>
                <input
                  id="hero-name-input"
                  type="text"
                  maxLength={18}
                  value={profile.name}
                  onChange={(e) => onChange({ ...profile, name: e.target.value })}
                  placeholder="ตั้งชื่อของคุณ..."
                  className="w-full px-3.5 py-2 rounded-lg bg-[#14110e] border border-[#73593a] text-[#fff6df] text-sm focus:outline-none focus:border-[#f0bd59]"
                />
              </div>

              <div>
                <div className="text-xs font-medium text-[#d6c29c] mb-1.5">เพศ</div>
                <div className="grid grid-cols-2 gap-2">
                  {(['male', 'female'] as Gender[]).map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => onChange({ ...profile, gender: g })}
                      className={`py-2 rounded-lg text-sm font-semibold cursor-pointer border transition-colors ${
                        profile.gender === g
                          ? 'bg-[#c98b2c] border-[#ffe394] text-[#1f1305]'
                          : 'bg-[#1c1713] border-[#59442d] text-[#e8d9be] hover:border-[#b58a4d]'
                      }`}
                    >
                      {g === 'male' ? 'ชาย' : 'หญิง'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Skin Color (Free Custom + Presets) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-[#d6c29c]">สีผิว (เลือกอิสระได้)</span>
                <label className="flex items-center gap-1.5 text-xs text-[#cbb58a] cursor-pointer">
                  <span>กำหนดเอง</span>
                  <input
                    type="color"
                    aria-label="เลือกสีผิวแบบกำหนดเอง"
                    value={profile.skinColor}
                    onChange={(e) => onChange({ ...profile, skinColor: e.target.value })}
                    className="w-6 h-6 rounded border border-[#8a6d49] bg-transparent cursor-pointer"
                  />
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {SKIN_TONE_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`สีผิว ${hex}`}
                    onClick={() => onChange({ ...profile, skinColor: hex })}
                    className={`w-8 h-8 rounded-lg cursor-pointer border-2 transition-transform hover:scale-105 ${
                      profile.skinColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-[#ffe184] scale-105'
                        : 'border-[#4a3a29]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* Hair Color */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="text-xs font-medium text-[#d6c29c]">สีผม</span>
                <input
                  type="color"
                  aria-label="เลือกสีผมแบบกำหนดเอง"
                  value={profile.hairColor}
                  onChange={(e) => onChange({ ...profile, hairColor: e.target.value })}
                  className="w-6 h-6 rounded border border-[#8a6d49] bg-transparent cursor-pointer"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {HAIR_COLOR_PRESETS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    aria-label={`สีผม ${hex}`}
                    onClick={() => onChange({ ...profile, hairColor: hex })}
                    className={`w-8 h-8 rounded-lg cursor-pointer border-2 transition-transform hover:scale-105 ${
                      profile.hairColor.toLowerCase() === hex.toLowerCase()
                        ? 'border-[#ffe184] scale-105'
                        : 'border-[#4a3a29]'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>

            {/* 4 Classes */}
            <div>
              <div className="text-xs font-medium text-[#d6c29c] mb-2 flex items-center gap-1.5">
                <Sword className="w-3.5 h-3.5 text-[#ffd257]" />
                <span>เลือกอาชีพ (อาวุธและสกิลเฉพาะตัว)</span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {CLASS_ORDER.map((cid) => {
                  const cls = CLASS_DEFS[cid];
                  const active = profile.classId === cid;
                  return (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => onChange({ ...profile, classId: cid })}
                      className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#36291b] border-[#f0c056]'
                          : 'bg-[#1a1612] border-[#4d3b27] hover:border-[#9e7a48]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-sm text-[#fff3cf]">{cls.nameTh}</span>
                        <span className="text-[11px] font-medium" style={{ color: cls.accentColor }}>
                          {cls.weaponNameTh}
                        </span>
                      </div>
                      <div className="text-xs text-[#bfa982] mt-1">{cls.roleTh}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Selected Class Skills Preview */}
            <div className="rounded-xl bg-[#16120e] border border-[#4a3824] p-3">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#ffe08a] mb-2">
                <Shield className="w-3.5 h-3.5" />
                <span>สกิลประจำอาชีพ {activeClass.nameTh}</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {activeClass.skills.map((sk) => (
                  <div key={sk.id} className="rounded-lg bg-[#211b15] p-2.5 border border-[#3f3020]">
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-bold text-[#fff4d6] truncate">{sk.nameTh}</span>
                      <span className="font-mono-num text-[11px] text-[#ffd466]">[{sk.keyLabel}]</span>
                    </div>
                    <div className="text-[11px] text-[#bba782] mt-1 leading-snug">{sk.descTh}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-5 py-3 border-t border-[#6e5435] bg-[#1a1510]">
          <button
            type="button"
            onClick={onClose}
            className="rpg-btn-primary px-6 py-2 rounded-lg font-bold text-sm cursor-pointer"
          >
            บันทึกตัวละคร
          </button>
        </div>
      </div>
    </div>
  );
}
