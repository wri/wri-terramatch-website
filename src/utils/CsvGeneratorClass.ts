import { downloadFileBlob } from "@/utils/network";

export class CSVGenerator {
  private csvRows: string[] = [];

  pushRow(cells: (string | number | undefined)[]) {
    this.csvRows.push(
      cells
        .map(cell => {
          if (cell == null || cell === "" || cell === 0 || Number.isNaN(cell)) return "";
          return `"${String(cell).replaceAll('"', '""')}"`;
        })
        .join(",")
    );
  }

  getCSVText() {
    return this.csvRows.join("\r\n");
  }

  download(fileName: string) {
    downloadFileBlob(new Blob([this.getCSVText()], { type: "text/csv" }), fileName);
  }
}
