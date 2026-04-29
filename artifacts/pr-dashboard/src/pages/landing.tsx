import { LandingLayout } from "@/components/landing-layout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, BarChart3, Eye, Globe, MessageSquare, Shield, Star, TrendingUp } from "lucide-react";

export default function LandingPage() {
  return (
    <LandingLayout>
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 md:pt-36 md:pb-40 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background"></div>
        <div className="container mx-auto px-4 md:px-6 text-center">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <BarChart3 className="w-4 h-4 mr-2" /> Your coverage, all in one place
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground leading-[1.1]">
              See exactly how <br className="hidden md:block" />
              <span className="text-primary">your brand is covered.</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Reputation Center is your exclusive window into the work Blue Bridge PR does for you — media mentions, review monitoring, social coverage, and sentiment analysis, all in real time.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link href="/sign-up">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 font-semibold">
                  Access your dashboard <ArrowRight className="ml-2 w-5 h-5" />
                </Button>
              </Link>
              <Link href="/sign-in">
                <Button variant="outline" size="lg" className="w-full sm:w-auto text-lg h-14 px-8 font-semibold bg-background">
                  Sign In
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section className="py-24 bg-card">
        <div className="container mx-auto px-4 md:px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-3xl font-bold mb-4">Everything we're doing for you, visible in one place</h2>
            <p className="text-muted-foreground text-lg">No more waiting for monthly reports. See your brand's presence the moment it happens.</p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard
              icon={Globe}
              title="Media Mentions"
              description="Every time your brand appears in the news, a blog, or an online publication, it shows up here — with full sentiment context."
            />
            <FeatureCard
              icon={MessageSquare}
              title="Social Coverage"
              description="Track what people are saying about you on Twitter, LinkedIn, Instagram, TikTok, Reddit, and more."
            />
            <FeatureCard
              icon={TrendingUp}
              title="Sentiment Trends"
              description="Understand whether your brand narrative is moving in a positive direction over time with clear, readable charts."
            />
            <FeatureCard
              icon={Star}
              title="Review Monitoring"
              description="Keep tabs on what customers are saying about you on Google, Yelp, G2, Trustpilot, and other review platforms."
            />
            <FeatureCard
              icon={Eye}
              title="Real-Time Updates"
              description="Your dashboard reflects the latest work as your Blue Bridge PR team adds new coverage — no delays, no lag."
            />
            <FeatureCard
              icon={Shield}
              title="Your Data, Secured"
              description="Everything in MediaCenter belongs to you. Your coverage data is private, encrypted, and never shared."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-primary text-primary-foreground text-center">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <h2 className="text-4xl font-bold mb-6">Ready to see your coverage?</h2>
          <p className="text-xl opacity-90 mb-10">Sign in to your Blue Bridge PR client portal and explore everything we've been building for your brand.</p>
          <Link href="/sign-in">
            <Button size="lg" variant="secondary" className="text-lg h-14 px-10 font-bold">
              Sign In to Your Dashboard
            </Button>
          </Link>
        </div>
      </section>
    </LandingLayout>
  );
}

function FeatureCard({ icon: Icon, title, description }: { icon: any, title: string, description: string }) {
  return (
    <div className="p-8 rounded-2xl bg-background border border-border/50 hover:border-primary/50 transition-colors shadow-sm">
      <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-6 text-primary">
        <Icon className="w-6 h-6" />
      </div>
      <h3 className="text-xl font-bold mb-3">{title}</h3>
      <p className="text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}
