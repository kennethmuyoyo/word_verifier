import { promises as fs } from 'fs';
import path from 'path';
import Papa from 'papaparse';
import { NextResponse } from 'next/server';

const csvFilePath = path.join(process.cwd(), 'word_list.csv');

interface WordRow {
  word: string;
  gloss: string;
  status: string;
}

export async function GET() {
  try {
    const fileContent = await fs.readFile(csvFilePath, 'utf-8');
    const parsed = Papa.parse<WordRow>(fileContent, {
      header: true,
      skipEmptyLines: true,
    });
    return NextResponse.json({ data: parsed.data });
  } catch (error) {
    console.error('Error reading CSV:', error);
    return NextResponse.json({ error: 'Failed to read CSV' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { word, status } = body;

    if (!word || !status) {
      return NextResponse.json({ error: 'Missing word or status' }, { status: 400 });
    }

    const fileContent = await fs.readFile(csvFilePath, 'utf-8');
    const parsed = Papa.parse<WordRow>(fileContent, {
      header: true,
      skipEmptyLines: true,
    });

    const updatedData = parsed.data.map((row) => {
      if (row.word === word) {
        return { ...row, status };
      }
      return row;
    });

    const csv = Papa.unparse(updatedData);
    await fs.writeFile(csvFilePath, csv);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error updating CSV:', error);
    return NextResponse.json({ error: 'Failed to update CSV' }, { status: 500 });
  }
}
