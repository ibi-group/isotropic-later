// The parts of node:timers that isotropic-later uses, for browsers.
const _callbackFunctionByImmediateIdMap = new Map(),
    _createTimer = id => {
        let hasRef = true;

        // A browser doesn't wait for timers before it closes a page, so ref and unref have nothing to do except remember.
        return {
            hasRef () {
                return hasRef;
            },
            id,
            ref () {
                hasRef = true;
            },
            unref () {
                hasRef = false;
            }
        };
    };

let _immediateCount = 0,
    _immediatePort = null;

export default {
    clearImmediate ({
        id
    }) {
        _callbackFunctionByImmediateIdMap.delete(id);
    },
    clearTimeout ({
        id
    }) {
        globalThis.clearTimeout(id); // eslint-disable-line isotropic/node/prefer-global/timers -- There is no node:timers module in a browser.
    },
    setImmediate (callbackFunction) {
        if (!_immediatePort) {
            // Browsers don't have setImmediate, and their setTimeout waits for at least 4 milliseconds when it's nested. A message arrives as soon as the browser is ready for another task.
            const {
                port1,
                port2
            } = new MessageChannel();

            port1.onmessage = ({
                data: id
            }) => {
                const callbackFunction = _callbackFunctionByImmediateIdMap.get(id);

                _callbackFunctionByImmediateIdMap.delete(id);
                callbackFunction?.();
            };

            _immediatePort = port2;
        }

        _immediateCount += 1;
        _callbackFunctionByImmediateIdMap.set(_immediateCount, callbackFunction);
        _immediatePort.postMessage(_immediateCount);

        return _createTimer(_immediateCount);
    },
    setTimeout (callbackFunction, duration) {
        return _createTimer(globalThis.setTimeout(callbackFunction, duration)); // eslint-disable-line isotropic/node/prefer-global/timers -- There is no node:timers module in a browser.
    }
};
