import { NextResponse } from "next/server";
import Irys from "@irys/sdk";

interface UploadBody {
  twitter: string;
  discordRoles: string;
  totalAllocation: number;
  rank: string | number;
}

export async function POST(req: Request) {
  try {
    const body: UploadBody = await req.json();

    // Initialize Irys with testnet (Ethereum Sepolia)
    const irys = await Irys.init({
      url: process.env.IRYS_NODE_URL!,
      privateKey: process.env.SEPOLIA_PRIVATE_KEY!,
      token: "ethereum",
    });

    const receipt = await irys.upload(
      JSON.stringify({
        username: body.twitter,
        discordRole: body.discordRoles,
        totalAllocation: body.totalAllocation,
        rank: body.rank,
      }),
      {
        tags: [{ name: "Content-Type", value: "application/json" }],
      }
    );

    return NextResponse.json({ id: receipt.id });
  } catch (err) {
    const error = err instanceof Error ? err.message : String(err);
    return NextResponse.json({ error }, { status: 500 });
  }
}