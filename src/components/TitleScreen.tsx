import { Coins, Map, ShoppingBag, Trophy, User, Volume2, VolumeX } from 'lucide-react';
import { useState } from 'react';
import { ACHIEVEMENT_DEFS } from '../game/achievements';
import { PlayerProfile } from '../game/types';

interface TitleScreenProps {
  profile: PlayerProfile;
  onStart: () => void;
  onOpenStages: () => void;
  onOpenCustomize: () => void;
  onOpenShop: () => void;
  onOpenTrophies: () => void;
  onToggleMute: () => void;
}

const COVER_ART_URL = '/src/assets/images/title_cover_maze_1798097594685.jpg';

export function TitleScreen({
  profile,
  onStart,
  onOpenStages,
  onOpenCustomize,
  onOpenShop,
  onOpenTrophies,
  onToggleMute,
}: TitleScreenProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const unlockedTrophies = profile.unlockedAchievements.length;

  return (
    <div className="fixed inset-0 z-20 flex flex-col items-center justify-between overflow-hidden bg-[#141720]">
      {/* Illustrated Fantasy Key-Art Backdrop: Hero facing away toward glowing maze archway */}
      {!imgFailed ? (
        <img
          src={COVER_ART_URL}
          alt="นักผจญภัยหันหลังมองไปยังประตูเขาวงกตแห่งแสง"
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
      ) : (
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 60%, #2e5938 0%, #192b28 48%, #10141f 100%)',
          }}
        />
      )}

      {/* Calm measured scrim strictly over top sky & lower edge for crisp contrast */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(180deg, rgba(13,16,28,0.62) 0%, rgba(13,16,28,0.18) 38%, rgba(13,16,28,0.08) 65%, rgba(12,11,10,0.72) 100%)',
        }}
      />

      {/* Top corner compact Gold readout & Mute button */}
      <div className="relative z-10 w-full flex items-center justify-between px-5 pt-4 sm:px-7 sm:pt-5">
        <div className="rpg-panel flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-sm font-semibold text-[#ffe082]">
          <Coins className="w-4 h-4 text-[#ffca3a]" />
          <span className="font-mono-num">{profile.coins.toLocaleString()} G</span>
          <span className="text-[#c7b38d] text-xs ml-1.5">· {profile.name}</span>
        </div>

        <button
          type="button"
          onClick={(e) => {
            onToggleMute();
            e.currentTarget.blur();
          }}
          aria-label={profile.muted ? 'เปิดเสียงเพลง' : 'ปิดเสียงเพลง'}
          className="rpg-btn-secondary w-10 h-10 rounded-lg flex items-center justify-center cursor-pointer"
        >
          {profile.muted ? <VolumeX className="w-5 h-5 text-[#ff8a7a]" /> : <Volume2 className="w-5 h-5 text-[#ffd97d]" />}
        </button>
      </div>

      {/* Upper-center calm negative space: Custom SVG Title Emblem & Start CTA */}
      <div className="relative z-10 flex flex-col items-center text-center px-4 -mt-20 sm:-mt-32">
        <svg
          viewBox="0 0 680 156"
          className="w-[330px] sm:w-[540px] md:w-[630px] h-auto animate-title-emblem"
          role="img"
          aria-label="Survive in the Maze"
        >
          <defs>
            <linearGradient id="goldTitleFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fff7d1" />
              <stop offset="45%" stopColor="#ffd15c" />
              <stop offset="100%" stopColor="#c4781c" />
            </linearGradient>
            <linearGradient id="runeLine" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="rgba(255,209,92,0)" />
              <stop offset="50%" stopColor="#ffe18c" />
              <stop offset="100%" stopColor="rgba(255,209,92,0)" />
            </linearGradient>
          </defs>

          {/* Ornamental fantasy crest divider */}
          <path d="M120 26 L560 26" stroke="url(#runeLine)" strokeWidth="2.5" />
          <polygon points="340,12 352,26 340,40 328,26" fill="#ffd257" stroke="#3d2206" strokeWidth="2.5" />

          {/* Main Emblem Title */}
          <text
            x="340"
            y="88"
            textAnchor="middle"
            fontFamily="'Chakra Petch', sans-serif"
            fontWeight="700"
            fontSize="60"
            letterSpacing="3"
            fill="url(#goldTitleFill)"
            stroke="#241304"
            strokeWidth="10"
            paintOrder="stroke fill"
          >
            SURVIVE
          </text>
          <text
            x="340"
            y="132"
            textAnchor="middle"
            fontFamily="'Chakra Petch', sans-serif"
            fontWeight="700"
            fontSize="36"
            letterSpacing="6"
            fill="#f4ead2"
            stroke="#1f1207"
            strokeWidth="7"
            paintOrder="stroke fill"
          >
            IN THE MAZE
          </text>

          {/* Subtle golden key flourish beneath */}
          <path d="M170 147 L510 147" stroke="url(#runeLine)" strokeWidth="2" />
        </svg>

        {/* Primary CTA */}
        <div className="mt-4 flex flex-col items-center gap-3">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="rpg-btn-primary px-10 py-3.5 rounded-xl font-display font-bold text-xl tracking-wide cursor-pointer whitespace-nowrap"
          >
            เริ่มเกม
          </button>

          {/* Compact secondary menu row (3 core actions) */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenStages}
              className="rpg-btn-secondary flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              <Map className="w-4 h-4 text-[#ffd257]" />
              <span>เลือกด่าน (50)</span>
            </button>
            <button
              type="button"
              onClick={onOpenCustomize}
              className="rpg-btn-secondary flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              <User className="w-4 h-4 text-[#8fd9ff]" />
              <span>ตัวละคร</span>
            </button>
            <button
              type="button"
              onClick={onOpenShop}
              className="rpg-btn-secondary flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              <ShoppingBag className="w-4 h-4 text-[#ff9ec0]" />
              <span>ร้านค้าสกิน</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrophies}
              className="rpg-btn-secondary flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium cursor-pointer whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-[#ffca3a]" />
              <span>หอเกียรติยศ ({unlockedTrophies}/{ACHIEVEMENT_DEFS.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom safe margin: Credit left + single-line control hint right */}
      <div className="relative z-10 w-full flex flex-wrap items-center justify-between gap-3 px-5 pb-3.5 text-xs text-[#efe3c8]/90">
        <span className="font-medium tracking-wide drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          ©itsmekorn2026
        </span>
        <span className="hidden sm:inline drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
          WASD เดิน · คลิก/J โจมตี · Space แดช · Q/E/R สกิล · P พักเกม
        </span>
      </div>
    </div>
  );
}
