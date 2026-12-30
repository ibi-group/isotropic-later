export default duration => {
    if (!(duration instanceof Temporal.Duration)) {
        return duration;
    }

    return duration.total({
        // The length of a week, month, or year depends on when it starts. A date has no time zone, so a day is always 24 hours.
        relativeTo: duration.weeks || duration.months || duration.years ?
            Temporal.Now.plainDateISO() :
            void null,
        unit: 'milliseconds'
    });
};
