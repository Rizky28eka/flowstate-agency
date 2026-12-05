interface PrintableInvoice {
    invoice_number: string;
    client_name: string;
    project_name: string;
    amount: number;
    status: string;
    due_date: string;
}

// Opens the browser print dialog, where the invoice can be saved as PDF.
export function printInvoice(invoice: PrintableInvoice) {
    const page = window.open('', '_blank');
    if (!page) return;

    const doc = page.document;
    doc.title = invoice.invoice_number;
    doc.body.style.cssText = 'font-family: system-ui, sans-serif; margin: 48px; color: #0f172a';

    const heading = doc.createElement('h1');
    heading.textContent = `Invoice ${invoice.invoice_number}`;

    const table = doc.createElement('table');
    table.style.cssText = 'width: 100%; border-collapse: collapse';
    const rows = [
        ['Client', invoice.client_name],
        ['Project', invoice.project_name],
        ['Due date', new Date(invoice.due_date).toLocaleDateString('id-ID')],
        ['Status', invoice.status],
        ['Amount', `Rp ${Number(invoice.amount).toLocaleString('id-ID')}`],
    ];
    for (const [label, value] of rows) {
        const row = table.insertRow();
        for (const text of [label, value]) {
            const cell = row.insertCell();
            cell.textContent = text ?? '-';
            cell.style.cssText = 'padding: 12px 0; border-bottom: 1px solid #e2e8f0';
        }
    }

    doc.body.append(heading, table);
    page.print();
}
