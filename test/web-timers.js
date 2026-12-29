import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _childProcess from 'node:child_process';
import _process from 'node:process';
import _test from 'node:test';
import _timers from 'node:timers';
import _timersPromises from 'node:timers/promises';
import _util from 'node:util';
import _webTimers from '../lib/web-timers.js';

_test.describe('web-timers', () => {
    const {
        mock: messageChannelMock
    } = _test.mock.method(globalThis, 'MessageChannel');

    _test.after(() => {
        // An open message channel keeps a Node.js process running.
        messageChannelMock.calls.forEach(({
            result: messageChannel
        }) => {
            messageChannel.port1.close();
        });
        messageChannelMock.restore();
    });

    _test.it('should only replace node:timers in a browser', async () => {
        _chai.expect(import.meta.resolve('#timers')).to.equal(import.meta.resolve('../lib/node-timers.js'));
        _chai.expect((await import('#timers')).default).to.equal(_timers);

        {
            const {
                stdout
            } = await _util.promisify(_childProcess.execFile)(_process.execPath, [
                '--conditions=browser',
                '--input-type=module',
                '--eval=console.log(import.meta.resolve(\'#timers\'))'
            ], {
                cwd: `${import.meta.dirname}/..`
            });

            _chai.expect(stdout.trim()).to.equal(import.meta.resolve('../lib/web-timers.js'));
        }
    });

    _test.it('should execute immediates in order', async () => {
        const executed = [];

        for (const name of [
            'a',
            'b',
            'c'
        ]) {
            _webTimers.setImmediate(() => {
                executed.push(name);
            });
        }

        _chai.expect(executed).to.deep.equal([]);

        await _timersPromises.setTimeout(20);

        _chai.expect(executed).to.deep.equal([
            'a',
            'b',
            'c'
        ]);
        _chai.expect(messageChannelMock.calls.length).to.equal(1);
    });

    _test.it('should clear an immediate', async () => {
        const executed = [],
            immediate = _webTimers.setImmediate(() => {
                executed.push('cleared');
            });

        _webTimers.setImmediate(() => {
            executed.push('not cleared');
        });
        _webTimers.clearImmediate(immediate);

        await _timersPromises.setTimeout(20);

        _chai.expect(executed).to.deep.equal([
            'not cleared'
        ]);
    });

    _test.it('should execute and clear timeouts', async () => {
        const beginTime = performance.now(),
            executed = [];

        _webTimers.clearTimeout(_webTimers.setTimeout(() => {
            executed.push('cleared');
        }, 5));

        await new Promise(resolve => {
            _webTimers.setTimeout(resolve, 20);
        });

        _chai.expect(executed).to.deep.equal([]);
        _chai.expect(performance.now() - beginTime).to.be.at.least(19);
    });

    _test.it('should remember ref and unref', () => {
        for (const {
            clear,
            timer
        } of [{
                clear: _webTimers.clearImmediate,
                timer: _webTimers.setImmediate(() => void null)
            }, {
                clear: _webTimers.clearTimeout,
                timer: _webTimers.setTimeout(() => void null, 1000)
            }]) {
            _chai.expect(timer.hasRef()).to.equal(true);
            timer.unref();
            _chai.expect(timer.hasRef()).to.equal(false);
            timer.ref();
            _chai.expect(timer.hasRef()).to.equal(true);
            clear(timer);
        }
    });
});
