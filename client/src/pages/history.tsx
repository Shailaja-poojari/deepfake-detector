import { useAnalyses } from "@/hooks/use-analyses";
import { ResultBadge } from "@/components/result-badge";
import { Button } from "@/components/ui/button";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { FileDown, Loader2 } from "lucide-react";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export default function HistoryPage() {
  const { data: analyses, isLoading } = useAnalyses();

  const exportPDF = () => {
    if (!analyses) return;

    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(20);
    doc.text("DeepTruth AI - Analysis Report", 14, 22);
    doc.setFontSize(11);
    doc.text(`Generated on: ${new Date().toLocaleDateString()}`, 14, 30);
    
    // Table
    const tableData = analyses.map(a => [
      new Date(a.timestamp!).toLocaleDateString(),
      a.fileName || "Live Session",
      a.type,
      a.result,
      `${a.confidence}%`
    ]);

    autoTable(doc, {
      head: [['Date', 'File Name', 'Type', 'Result', 'Confidence']],
      body: tableData,
      startY: 40,
    });

    doc.save("analysis-report.pdf");
  };

  if (isLoading) return <div className="flex justify-center p-20"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Analysis History</h2>
          <p className="text-muted-foreground">Detailed log of all forensic scans</p>
        </div>
        <Button onClick={exportPDF} variant="outline">
          <FileDown className="w-4 h-4 mr-2" /> Export Report
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Log Entries</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Filename/Source</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Result</TableHead>
                <TableHead className="text-right">Confidence</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {analyses?.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-10 text-muted-foreground">
                    No records found
                  </TableCell>
                </TableRow>
              ) : (
                analyses?.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-mono text-xs">
                      {new Date(item.timestamp!).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-medium">{item.fileName || `Session #${item.id}`}</TableCell>
                    <TableCell className="capitalize">{item.type}</TableCell>
                    <TableCell>
                      <ResultBadge 
                        result={item.result as "Deepfake" | "Authentic"} 
                        confidence={item.confidence}
                        size="sm"
                      />
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {item.confidence}%
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
