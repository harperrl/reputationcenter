import { LandingLayout } from "@/components/landing-layout";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ArrowRight, BarChart3, Globe, LineChart, MessageSquare, Shield, Users, Zap } from "lucide-react";

export default function LandingPage() {
  return (
    <LandingLayout>
      {/* Hero Section */}
      <section className="relative pt-24 pb-32 md:pt-36 md:pb-40 overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-primary/10 via-background to-background"></div>
        <div className="container mx-auto px-4 md:px-6 text-center">
          <div className="max-w-4xl mx-auto space-y-8">
            <div className="inline-flex items-center px-3 py-1 rounded-full bg-primary/10 text-primary text-sm font-medium mb-4">
              <Zap className="w-4 h-4 mr-2" /> The new standard for PR teams
            </div>
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-foreground leading-[1.1]">
              Media intelligence that <br className="hidden md:block" />
              <span className="text-primary">actually makes sense.</span>
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Stop drowning in Google Alerts. MediaCenter gives PR professionals a real-time command center for brand health, sentiment, and media coverage across the web and social.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
              <Link href="/sign-up">
                <Button size="lg" className="w-full sm:w-auto text-lg h-14 px-8 font-semibold">
                  Start your free trial <ArrowRight className="ml-2 w-5 h-5" />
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
            <h2 className="text-3xl font-bold mb-4">Everything you need to manage your clients</h2>
            <p className="text-muted-foreground text-lg">Powerful tracking, intuitive reporting, and instant sentiment analysis.</p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            <FeatureCard 
              icon={Globe} 
              title="Global Media Monitoring" 
              description="Track mentions across millions of news sites, blogs, and publications in real-time."
            />
            <FeatureCard 
              icon={MessageSquare} 
              title="Social Listening" 
              description="Capture the conversation on Twitter, LinkedIn, Reddit, TikTok, and more."
            />
            <FeatureCard 
              icon={LineChart} 
              title="Sentiment Analysis" 
              description="Understand how people feel about your clients with AI-powered sentiment scoring."
            />
            <FeatureCard 
              icon={Users} 
              title="Client Management" 
              description="Keep all your clients separated with dedicated dashboards and custom trackers."
            />
            <FeatureCard 
              icon={BarChart3} 
              title="Beautiful Reports" 
              description="Generate stunning coverage reports that clients actually want to read."
            />
            <FeatureCard 
              icon={Shield} 
              title="Crisis Alerts" 
              description="Get notified instantly when negative sentiment spikes around your key terms."
            />
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 bg-primary text-primary-foreground text-center">
        <div className="container mx-auto px-4 md:px-6 max-w-3xl">
          <h2 className="text-4xl font-bold mb-6">Ready to upgrade your PR stack?</h2>
          <p className="text-xl opacity-90 mb-10">Join the forward-thinking agencies using MediaCenter to stay ahead of the narrative.</p>
          <Link href="/sign-up">
            <Button size="lg" variant="secondary" className="text-lg h-14 px-10 font-bold">
              Get Started Now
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
