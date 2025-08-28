'use client';

import React, { useState, useEffect, useCallback } from "react";
import axios from "axios";
import debounce from "lodash/debounce";

interface LeaderboardEntry {
  rank: number;
  username: string;
}

const AllocationCard: React.FC = () => {
  const [twitterUsername, setTwitterUsername] = useState("");
  const [discordUsername, setDiscordUsername] = useState("");
  const [leaderboardAllocation, setLeaderboardAllocation] = useState(0);
  const [discordAllocation, setDiscordAllocation] = useState(0);
  const [totalAllocation, setTotalAllocation] = useState(0);
  const [rank, setRank] = useState("-");
  const [discordRoles, setDiscordRoles] = useState("-");
  const [uploadStatus, setUploadStatus] = useState("");
  const [isLoadingX, setIsLoadingX] = useState(false);
  const [isLoadingDiscord, setIsLoadingDiscord] = useState(false);
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardEntry[]>([]);
  const [confettiActive, setConfettiActive] = useState(false);
  const [isClient, setIsClient] = useState(false);

  const discordRoleMap: Record<string, string> = {
    shugo: "Shugo",
    senshi: "Senshi",
    shihan: "Shihan",
  };

  const roleValues: Record<string, number> = {
    Shugo: 700,
    Senshi: 2000,
    Shihan: 4000,
  };

  const colors = ["bg-cyan-400", "bg-pink-400", "bg-purple-400", "bg-blue-400"];

  const getRandomColor = () => colors[Math.floor(Math.random() * colors.length)];

  const getAllocationFromRank = useCallback((userRank: number) => {
    if (userRank === 1) return 30000;
    if (userRank === 2) return 25000;
    if (userRank === 3) return 23000;
    if (userRank <= 10) return 20000;
    if (userRank <= 20) return 18000;
    if (userRank <= 30) return 12000;
    if (userRank <= 50) return 10000;
    if (userRank <= 100) return 6000 + Math.floor(Math.random() * 2000);
    if (userRank <= 200) return 4000 + Math.floor(Math.random() * 1000);
    if (userRank <= 500) return 2000 + Math.floor(Math.random() * 1000);
    return 200 + Math.floor(Math.random() * 800);
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const response = await axios.get("/api/kaito-rank");
      const data = response.data.leaderboard || [];
      setLeaderboardData(data);
      return data;
    } catch (err) {
      console.error(err);
      return [];
    }
  };

  const checkXDebounced = debounce(async (username: string) => {
    setIsLoadingX(true);
    let data = leaderboardData;
    if (data.length === 0) data = await fetchLeaderboard();
    const found = data.find((entry) => entry.username.toLowerCase() === username.toLowerCase());
    const userRank = found ? found.rank : data.length + Math.floor(Math.random() * 1000) + 1;
    setLeaderboardAllocation(getAllocationFromRank(userRank));
    setRank(userRank > 500 ? "501+" : userRank.toString());
    setIsLoadingX(false);
  }, 400);

  const checkDiscordDebounced = debounce((username: string) => {
    setIsLoadingDiscord(true);
    const role = discordRoleMap[username.toLowerCase()] || null;
    let alloc = 0;
    if (role) {
      alloc = roleValues[role] + Math.floor(Math.random() * 400 - 200);
      setDiscordRoles(role);
    } else setDiscordRoles("-");
    setDiscordAllocation(alloc);
    setIsLoadingDiscord(false);
  }, 400);

  useEffect(() => {
    setIsClient(true);
  }, []);

  useEffect(() => {
    setTotalAllocation(leaderboardAllocation + discordAllocation);
  }, [leaderboardAllocation, discordAllocation]);

  const handleUpload = async () => {
    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          twitter: twitterUsername,
          discord: discordUsername,
          totalAllocation,
          rank,
          discordRoles,
        }),
      });
      const data = await res.json();
      setUploadStatus(
        res.ok
          ? `✅ Success: ${data.id} - View at <a href="https://gateway.irys.xyz/${data.id}" class="text-cyan-400 underline">https://gateway.irys.xyz/${data.id}</a>`
          : `❌ Error: ${data.error}`
      );
      if (res.ok) {
        setConfettiActive(true);
        setTimeout(() => setConfettiActive(false), 3000);
      }
    } catch (err: any) {
      setUploadStatus(`❌ Error: ${err.message}`);
    }
  };

  return (
    <div className="w-screen h-screen flex justify-center items-center bg-black relative overflow-hidden">
      {/* Motion background */}
      <div className="absolute top-0 left-0 w-full h-full bg-gradient-to-br from-[#0f0f0f] to-[#111] animate-pulse opacity-80"></div>

      {/* Confetti */}
      {confettiActive && (
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          {[...Array(200)].map((_, i) => (
            <span
              key={i}
              className={`absolute w-2 h-2 ${getRandomColor()} rounded-full animate-fall`}
              style={{
                left: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
                animationDuration: `${Math.random() * 3 + 2}s`,
              }}
            />
          ))}
        </div>
      )}

      <div className="relative z-10 bg-[#111] p-8 rounded-xl shadow-2xl w-[90%] max-w-[1200px] flex flex-col gap-6">
        {/* Logo in top left */}
        <div className="absolute top-4 left-4 text-4xl font-orbitron font-bold italic text-cyan-400 glow-logo tracking-wide animate-lightning-logo relative overflow-hidden">
          IRYS
          {isClient &&
            [...Array(10)].map((_, i) => (
              <span
                key={i}
                className={`absolute w-1 h-[2px] ${getRandomColor()} animate-sparkle-fast`}
                style={{
                  top: `${Math.random() * 100}%`,
                  left: `${Math.random() * 100}%`,
                  animationDelay: `${Math.random() * 2}s`,
                }}
              />
            ))}
        </div>

        {/* Title */}
        <h1 className="text-5xl text-white font-bold text-center">
          <span className="font-orbitron text-cyan-400 glow-title animate-lightning-logo relative overflow-hidden">
            Irys
            {isClient &&
              [...Array(5)].map((_, i) => (
                <span
                  key={i}
                  className={`absolute w-1 h-[2px] ${getRandomColor()} animate-sparkle-fast`}
                  style={{
                    top: `${Math.random() * 100}%`,
                    left: `${Math.random() * 100}%`,
                    animationDelay: `${Math.random() * 2}s`,
                  }}
                />
              ))}
          </span> Checker
        </h1>

        <div className="flex gap-8">
          {/* Left side */}
          <div className="flex flex-col gap-4 w-1/2">
            <div className="flex gap-4">
              <input
                type="text"
                placeholder="X/Twitter username"
                value={twitterUsername}
                onChange={(e) => setTwitterUsername(e.target.value)}
                className="flex-1 p-3 rounded-lg bg-[#222] text-white border border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
              <button
                onClick={() => checkXDebounced(twitterUsername)}
                className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold"
              >
                {isLoadingX ? "Checking..." : "Check X"}
              </button>
            </div>

            <div className="flex gap-4">
              <input
                type="text"
                placeholder="Discord role"
                value={discordUsername}
                onChange={(e) => setDiscordUsername(e.target.value)}
                className="flex-1 p-3 rounded-lg bg-[#222] text-white border border-cyan-400 focus:outline-none focus:ring-2 focus:ring-cyan-500"
              />
              <button
                onClick={() => checkDiscordDebounced(discordUsername)}
                className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold"
              >
                {isLoadingDiscord ? "Checking..." : "Check Discord"}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-white">Rank: {rank}</p>
              <p className="text-white">Discord Roles: {discordRoles}</p>
            </div>

            <a
              href="https://yaps.kaito.ai/irys"
              className="px-6 py-3 bg-[#1da1f2] text-white rounded-lg font-semibold hover:bg-[#0d95e8] hover:shadow-lg transition-shadow"
            >
              View Leaderboard
            </a>
          </div>

          {/* Thin white line */}
          <div className="w-[1px] bg-white/20 h-full mx-8"></div>

          {/* Right side */}
          <div className="flex flex-col gap-6 w-1/2">
            <div className="relative p-6 rounded-lg border border-cyan-400 glow-box flex flex-col gap-2 overflow-hidden text-white">
              <p>Leaderboard Allocation: {leaderboardAllocation} IRYS</p>
              <p>Discord Allocation: {discordAllocation} IRYS</p>
              <p>Total Allocation: {totalAllocation} IRYS</p>
              {isClient &&
                [...Array(50)].map((_, i) => (
                  <span
                    key={i}
                    className={`absolute w-1 h-1 ${getRandomColor()} rounded-full animate-sparkle`}
                    style={{
                      top: `${Math.random() * 100}%`,
                      left: `${Math.random() * 100}%`,
                      animationDelay: `${Math.random() * 2}s`,
                    }}
                  />
                ))}
            </div>

            <button
              className="px-6 py-3 bg-gray-600 text-white rounded-lg font-semibold cursor-not-allowed relative overflow-hidden glow-box"
            >
              Claim (Coming Soon)
              {isClient &&
                [...Array(30)].map((_, i) => (
                  <span
                    key={i}
                    className={`absolute w-1 h-1 ${getRandomColor()} rounded-full animate-sparkle`}
                    style={{
                      top: `${Math.random() * 100}%`,
                      left: `${Math.random() * 100}%`,
                      animationDelay: `${Math.random() * 2}s`,
                    }}
                  />
                ))}
            </button>

            <button
              onClick={handleUpload}
              className="px-6 py-3 bg-cyan-500 hover:bg-cyan-600 text-white rounded-lg font-semibold relative overflow-hidden glow-box"
            >
              Upload Allocation to Irys
              {isClient &&
                [...Array(30)].map((_, i) => (
                  <span
                    key={i}
                    className={`absolute w-1 h-1 ${getRandomColor()} rounded-full animate-sparkle`}
                    style={{
                      top: `${Math.random() * 100}%`,
                      left: `${Math.random() * 100}%`,
                      animationDelay: `${Math.random() * 2}s`,
                    }}
                  />
                ))}
            </button>

            <p
              className={`text-center ${uploadStatus.includes("Success") ? "text-green-400" : "text-red-400"}`}
              dangerouslySetInnerHTML={{ __html: uploadStatus }}
            />
          </div>
        </div>

        <div className="flex gap-6 justify-center mt-4">
          <a
            href="https://discord.gg/irysstage"
            className="px-6 py-3 bg-[#7289da] text-white rounded-lg font-semibold hover:bg-[#5b6eae] hover:shadow-lg transition-shadow"
          >
            Follow Irys on Discord
          </a>
          <a
            href="https://x.com/IRySStage"
            className="px-6 py-3 bg-[#1da1f2] text-white rounded-lg font-semibold hover:bg-[#0d95e8] hover:shadow-lg transition-shadow"
          >
            Follow Irys on X
          </a>
         
        </div>

        {/* Footer */}
        <p className="text-white text-center mt-4 text-sm">
          Developed by <a href="https://x.com/boyykennn?s=21" className="text-cyan-400 hover:underline">Kennboy</a>
        </p>
      </div>
    </div>
  );
};

export default AllocationCard;