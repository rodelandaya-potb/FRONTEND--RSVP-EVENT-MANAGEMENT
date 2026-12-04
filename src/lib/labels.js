// RSVP answers as guests and organizers see them. Keys match the API values.
export const STATUS_LABEL = { yes: 'Attending', maybe: 'Tentative', no: 'Not attending' };
export const STATUS_ORDER = ['yes', 'maybe', 'no'];

export const additionalGuests = n => (n === 1 ? '1 additional guest' : `${n} additional guests`);
