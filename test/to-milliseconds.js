import _chai from 'isotropic-dev-dependencies/lib/chai.js';
import _test from 'node:test';
import _toMilliseconds from '../lib/to-milliseconds.js';

const _day = 24 * 60 * 60 * 1000;

_test.describe('to-milliseconds', () => {
    _test.it('should return anything that is not a duration', () => {
        for (const value of [
            -1,
            0,
            1.5,
            Infinity,
            null,
            void null
        ]) {
            _chai.expect(_toMilliseconds(value)).to.equal(value);
        }
    });

    _test.it('should convert durations that always have the same length', () => {
        _chai.expect(_toMilliseconds(Temporal.Duration.from({
            microseconds: 500,
            milliseconds: 1
        }))).to.equal(1.5);
        _chai.expect(_toMilliseconds(Temporal.Duration.from({
            days: 1
        }))).to.equal(_day);

        // This is past the last date that Temporal can represent, so there must not be a starting date.
        _chai.expect(_toMilliseconds(Temporal.Duration.from({
            days: 1000000000
        }))).to.equal(1000000000 * _day);
    });

    _test.it('should convert weeks, months, and years starting today', test => {
        test.mock.method(Temporal.Now, 'plainDateISO', () => Temporal.PlainDate.from('2027-02-15'));

        for (const {
            days,
            duration
        } of [{
                days: 14,
                duration: {
                    weeks: 2
                }
            }, {
                days: 28,
                duration: {
                    months: 1
                }
            }, {
                days: 59,
                duration: {
                    months: 2
                }
            }, {
                days: 365,
                duration: {
                    years: 1
                }
            }, {
                days: 731,
                duration: {
                    years: 2
                }
            }, {
                days: 28.5,
                duration: {
                    hours: 12,
                    months: 1
                }
            }, {
                days: -31,
                duration: {
                    months: -1
                }
            }]) {
            _chai.expect(_toMilliseconds(Temporal.Duration.from(duration))).to.equal(days * _day);
        }
    });
});
