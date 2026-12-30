import _Cancel from 'isotropic-cancel';
import _Error from 'isotropic-error';
import _timers from '#timers';
import _toMilliseconds from './to-milliseconds.js';

// setTimeout uses a signed 32-bit integer. It doesn't wait at all if the duration is longer than this, which is almost 25 days.
const _maximumTimeout = 2 ** 31 - 1,

    _later = (duration, callbackFunction) => {
        duration = _toMilliseconds(duration);

        let clearTimer,
            rejectFunction,
            timer;

        const cancel = _Cancel({
                onCancel: ({
                    error
                }) => {
                    if (clearTimer && timer) {
                        clearTimer(timer);
                        clearTimer = void null;
                        timer = void null;
                    }

                    if (rejectFunction && error) {
                        rejectFunction(error);
                    }
                },
                subject: 'Later'
            }),
            timerFunction = () => {
                if (!cancel.canceled) {
                    cancel.complete();
                    callbackFunction();
                }
            };

        if (duration < 0) {
            queueMicrotask(timerFunction);
        } else if (duration === 0) {
            clearTimer = _timers.clearImmediate;
            timer = _timers.setImmediate(timerFunction);
        } else if (duration > _maximumTimeout) {
            let remainingDuration = duration;

            const startNextTimer = () => {
                const hasRef = !timer || timer.hasRef();

                if (remainingDuration > _maximumTimeout) {
                    remainingDuration -= _maximumTimeout;
                    timer = _timers.setTimeout(startNextTimer, _maximumTimeout);
                } else {
                    timer = _timers.setTimeout(timerFunction, remainingDuration);
                }

                if (!hasRef) {
                    timer.unref();
                }
            };

            clearTimer = _timers.clearTimeout;
            startNextTimer();
        } else {
            clearTimer = _timers.clearTimeout;
            timer = _timers.setTimeout(timerFunction, duration);
        }

        return Object.defineProperties(
            typeof callbackFunction === 'function' ?
                {} :
                new Promise((resolve, reject) => {
                    callbackFunction = resolve;
                    rejectFunction = reject;
                }),
            {
                cancel: {
                    configurable: true,
                    enumerable: true,
                    value (config) {
                        cancel.cancel(config);

                        return this;
                    }
                },
                canceled: {
                    configurable: true,
                    enumerable: true,
                    get () {
                        return cancel.canceled;
                    }
                },
                completed: {
                    configurable: true,
                    enumerable: true,
                    get () {
                        return cancel.completed && !cancel.canceled;
                    }
                },
                hasRef: {
                    configurable: true,
                    enumerable: true,
                    value () {
                        if (cancel.completed) {
                            return false;
                        }

                        return timer ?
                            timer.hasRef() :
                            true;
                    }
                },
                ref: {
                    configurable: true,
                    enumerable: true,
                    value () {
                        if (timer) {
                            timer.ref();
                        }

                        return this;
                    }
                },
                unref: {
                    configurable: true,
                    enumerable: true,
                    value () {
                        if (timer) {
                            timer.unref();
                        }

                        return this;
                    }
                },
                [Symbol.dispose]: {
                    configurable: true,
                    enumerable: true,
                    value () {
                        this.cancel({
                            reason: _Error({
                                message: 'Disposed',
                                name: 'DisposedError'
                            })
                        });
                    }
                }
            }
        );
    };

_later.asap = callbackFunction => _later(-1, callbackFunction);
_later.soon = callbackFunction => _later(0, callbackFunction);

export default _later;
