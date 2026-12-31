import coverageLib from 'istanbul-lib-coverage';
import instrumentLib from 'istanbul-lib-instrument';
import reportLib from 'istanbul-lib-report';
import reports from 'istanbul-reports';
import { chromium } from 'playwright';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const { createCoverageMap } = coverageLib;
const { createInstrumenter } = instrumentLib;
const { createContext } = reportLib;
const root = resolve(fileURLToPath(new URL('..', import.meta.url)));
const localChromium = ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(
    existsSync
);
const browser = await chromium.launch({
    headless: true,
    executablePath: process.env.CHROME_BIN || localChromium,
    args: ['--no-sandbox', '--disable-dev-shm-usage']
});
const page = await browser.newPage();
const errors = [];

page.on('pageerror', (error) => errors.push(error.message));

try {
    await page.setContent(
        '<!doctype html><html><head></head><body></body></html>'
    );
    await page.addScriptTag({
        path: resolve(root, 'node_modules/mocha/mocha.js')
    });
    await page.evaluate(() =>
        window.mocha.setup({ ui: 'bdd', reporter: 'spec' })
    );

    for (const script of [
        'sinon/pkg/sinon.js',
        'angular/angular.js',
        'angular-mocks/angular-mocks.js',
        'test/helpers/notify-mock.js',
        'simple-web-notification/web-notification.js'
    ]) {
        const scriptPath = script.startsWith('test/')
            ? resolve(root, script)
            : resolve(root, 'node_modules', script);
        await page.addScriptTag({ path: scriptPath });
    }

    const chaiSource = readFileSync(
        resolve(root, 'node_modules/chai/index.js'),
        'utf8'
    );
    await page.addScriptTag({
        content: `${chaiSource}\nwindow.assert = assert;`,
        type: 'module'
    });

    const sourcePath = resolve(root, 'angular-web-notification.js');
    const instrumenter = createInstrumenter({
        coverageVariable: '__coverage__'
    });
    const source = readFileSync(sourcePath, 'utf8');
    await page.addScriptTag({
        content: instrumenter.instrumentSync(source, sourcePath)
    });
    await page.addScriptTag({
        path: resolve(root, 'test/spec/angular-web-notification-spec.js')
    });

    const testResult = await page.evaluate(
        () =>
            new Promise((resolve) => {
                const runner = window.mocha.run();
                runner.once('end', () =>
                    resolve({
                        failures: runner.failures,
                        passes: runner.stats.passes,
                        tests: runner.stats.tests
                    })
                );
            })
    );

    if (errors.length > 0) {
        throw new Error(errors.join('\n'));
    }
    if (testResult.failures > 0) {
        throw new Error(`${testResult.failures} browser test(s) failed.`);
    }

    const coverage = await page.evaluate(() => window.__coverage__);
    const coverageMap = createCoverageMap(coverage);
    const summary = coverageMap.getCoverageSummary();
    for (const metric of ['statements', 'functions', 'lines', 'branches']) {
        if (summary[metric].pct < 100) {
            throw new Error(
                `${metric} coverage is ${summary[metric].pct}%, expected 100%.`
            );
        }
    }

    const context = createContext({
        dir: resolve(root, 'coverage'),
        coverageMap
    });
    reports.create('lcovonly').execute(context);
    console.log(
        `Browser tests: ${testResult.passes}/${testResult.tests} passed; ` +
            `coverage: ${summary.statements.pct}% statements, ${summary.branches.pct}% branches`
    );
} finally {
    await browser.close();
}
