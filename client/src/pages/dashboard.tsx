import { useAnalysisStats } from "@/hooks/use-analyses";
import { StatsCard } from "@/components/stats-card";
import { ResultBadge } from "@/components/result-badge";
import { 
  Activity, 
  ShieldAlert, 
  ShieldCheck, 
  FileVideo,
  ArrowRight
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "wouter";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from "recharts";

export default function Dashboard() {
  const { data: stats, isLoading } = useAnalysisStats();

  if (isLoading) {
    return (
      <div className="space-y-6 p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
          <Skeleton className="h-40 rounded-xl" />
        </div>
        <Skeleton className="h-96 rounded-xl" />
      </div>
    );
  }

  const chartData = [
    { name: 'Authentic', value: stats?.authentic || 0, color: '#22c55e' },
    { name: 'Deepfake', value: stats?.deepfakes || 0, color: '#ef4444' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Overview of forensic analysis activities</p>
        </div>
        <div className="flex gap-3">
          <Link href="/upload">
            <Button>
              <FileVideo className="w-4 h-4 mr-2" /> New Analysis
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <StatsCard
          title="Total Scanned"
          value={stats?.total || 0}
          icon={<Activity className="w-6 h-6" />}
          color="primary"
        />
        <StatsCard
          title="Deepfakes Detected"
          value={stats?.deepfakes || 0}
          icon={<ShieldAlert className="w-6 h-6" />}
          color="danger"
        />
        <StatsCard
          title="Authentic Media"
          value={stats?.authentic || 0}
          icon={<ShieldCheck className="w-6 h-6" />}
          color="success"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity List */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Analysis</CardTitle>
            <Link href="/history">
              <Button variant="ghost" size="sm" className="text-xs">
                View All <ArrowRight className="w-3 h-3 ml-1" />
              </Button>
            </Link>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats?.recent.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground border-2 border-dashed rounded-lg">
                  No analysis performed yet
                </div>
              ) : (
                stats?.recent.map((item) => (
                  <div key={item.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-slate-50 transition-colors dark:hover:bg-slate-900">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                        {item.type === 'video' ? <FileVideo className="w-5 h-5 text-slate-500" /> : <Activity className="w-5 h-5 text-slate-500" />}
                      </div>
                      <div>
                        <p className="font-medium">{item.fileName || `Live Session #${item.id}`}</p>
                        <p className="text-xs text-muted-foreground">{new Date(item.timestamp!).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <ResultBadge 
                      result={item.result as "Deepfake" | "Authentic"} 
                      confidence={item.confidence} 
                    />
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Distribution Chart */}
        <Card>
          <CardHeader>
            <CardTitle>Threat Distribution</CardTitle>
          </CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData}>
                <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '8px', border: '1px solid hsl(var(--border))' }}
                  cursor={{ fill: 'transparent' }}
                />
                <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                  {chartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
