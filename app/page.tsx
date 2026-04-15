import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const features = [
  {
    title: "Semantic Retrieval",
    description:
      "Ask naturally and pull the most relevant chunks from your personal knowledge base.",
  },
  {
    title: "Grounded Responses",
    description:
      "Answer generation is guided by retrieved context, designed to reduce hallucinations.",
  },
  {
    title: "Memory-Aware Chat",
    description:
      "Multi-turn conversations keep context so follow-ups feel coherent and useful.",
  },
];

export default function Home() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-slate-950 text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(34,211,238,0.2),transparent_35%),radial-gradient(circle_at_80%_30%,rgba(59,130,246,0.2),transparent_40%),linear-gradient(to_bottom,rgba(2,6,23,0.65),rgba(2,6,23,1))]" />
      <section className="relative mx-auto flex w-full max-w-6xl flex-col px-6 pb-24 pt-20 sm:px-10 lg:pt-28">
        <div className="max-w-3xl">
          <p className="mb-5 inline-flex rounded-full border border-cyan-400/30 bg-cyan-400/10 px-4 py-1 text-xs font-medium uppercase tracking-[0.2em] text-cyan-300">
            Personal RAG Workspace
          </p>
          <h1 className="text-balance text-4xl font-semibold leading-tight text-white sm:text-6xl">
            Build your second brain. Chat with your own knowledge.
          </h1>
          <p className="mt-6 max-w-2xl text-pretty text-base leading-7 text-slate-300 sm:text-lg">
            A production-style foundation for your personal knowledge assistant,
            ready for document ingestion, retrieval, and grounded LLM responses.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/chat">
              <Button size="lg" className="font-semibold">
                Go To Chat
              </Button>
            </Link>
            <a href="#features">
              <Button variant="outline" size="lg">
                Explore Features
              </Button>
            </a>
          </div>
        </div>

        <div
          id="features"
          className="mt-14 grid grid-cols-1 gap-4 md:grid-cols-3"
        >
          {features.map((feature) => (
            <Card key={feature.title}>
              <CardHeader>
                <CardTitle>{feature.title}</CardTitle>
                <CardDescription>{feature.description}</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="h-1.5 w-16 rounded-full bg-gradient-to-r from-cyan-400 to-blue-500" />
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </main>
  );
}
