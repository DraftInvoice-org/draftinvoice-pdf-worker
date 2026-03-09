import handler from './api/generate';
import fs from 'fs';

(async () => {
    const req = {
        method: 'POST',
        body: {
            html: '<html><body><h1>B2B API Test</h1><p>Generating PDF successfully!</p></body></html>'
        }
    } as any;

    const res = {
        status: (code: number) => {
            console.log('Set status:', code);
            return res;
        },
        json: (data: any) => {
            console.log('Result JSON:', data);
            return res;
        },
        setHeader: (key: string, value: string) => {
            console.log('Set header:', key, value);
            return res;
        },
        send: (buffer: Buffer) => {
            console.log('Success! Received buffer of length:', buffer.length);
            fs.writeFileSync('output.pdf', buffer);
            console.log('Wrote output.pdf successfully.');
            return res;
        }
    } as any;

    console.log('Starting handler test...');
    await handler(req, res);
    console.log('Test script finished.');
})().catch(err => {
    console.error('Test script failed:', err);
});
