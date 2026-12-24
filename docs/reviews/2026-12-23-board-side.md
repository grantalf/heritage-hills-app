# Review of the board's side (December 23, 2026)

What was reviewed: alerts (write, fix, take down), events (add, change, cancel), minutes, decisions and the feedback button, plus what neighbors see of them. Done by the same session that built it, with the two project checklists. A separate reviewer should repeat it once the real server exists (HANDOVER.md, T-02). Nothing here is legal advice.

## Result

| Area | Result | Notes |
|---|---|---|
| Plain language | Pass | About 2nd to 3rd grade by formula. No sentence over 16 words. Buttons are verbs |
| Accessibility (WCAG 2.2 AA) | Pass on the web build | 28 screens in 5 setups: no contrast, size, overflow or script errors. Not tried with VoiceOver or TalkBack |
| Small phone, large phone, largest text, dark mode | Pass on the web build | 320 and 360 wide up to 430 wide. On a 320-wide phone calendar days are 40 wide, all others are 44 or more |
| English and Spanish | Pass, needs a native reader | All text is in both. Spanish written by Claude |
| Data collected | Pass | No personal data. Forms warn about names and home addresses, because these pages are public |
| Who can do what | Pass in the draft | The store refuses everyone but the board, with a test for each action. The real server must do the same (below) |
| Two people for urgent alerts | Pass in the draft | Also covers making an alert urgent, or changing an urgent one. Taking one down needs one person, so a false alarm stops fast |
| Outside services | Pass | None are contacted |
| Keeping and deleting | Pass | Earlier alerts go back one year. Unposted words stay on the phone for 30 days at most, and "Delete my information" clears them |
| Ownership | Open | The feedback button needs an address the association owns (`src/lib/contacts.ts`) |

## Found and fixed
1. **A screen reader never said "Canceled" on the board's list.** Rows had a spoken name that left their tags out. Rows and events now speak every word they show. This also closes most of R-15.
2. **Number buttons were 41 to 43 wide.** They are now at least 48.
3. **Spanish times ended a sentence with two periods** ("p.m..").
4. **Nothing told the board that a place and a video link are public.** Both now say so.
5. **A decision can never be removed,** so its form now asks the board to leave out neighbors' names.

## What the real server must enforce (adds to B-1 to B-23)
- **B-24** Only an office or a named coordinator can post, change, take down, cancel or approve anything here. Test each action as a visitor and as a neighbor.
- **B-25** The server sets every time and records which role did it. Each action goes to the audit log. The public never sees who.
- **B-26** The two-person rule covers a new urgent alert, turning an alert urgent, and changing or downgrading an urgent one. Confirming a change to an alert that was taken down meanwhile does nothing.
- **B-27** A waiting alert is visible to the board only.
- **B-28** An alert taken down as a mistake has no words in any public list, search, push message or export. The board's own log keeps them.
- **B-29** The server repeats every check in `src/lib/board.ts`: lengths, https links only, phone numbers, real dates, and that a decision only fixes an entry that exists.
- **B-30** No role can change approved minutes. The server writes the record's check code into them.
- **B-31** A canceled event takes no new answers. People who said yes or maybe are told.
- **B-32** Posting is limited per hour, and the other officers get an email when an alert goes up or comes down. This is how a stolen board account gets noticed (T7).
- **B-33** Two officers can hide the words of a decision for a legal or privacy reason. Its number, date and check code stay, with a note, so the record still verifies. Needs the attorney and the board first.

## Questions for the attorney
1. Do the bylaws or Texas law say how meetings must be announced and minutes kept? Until answered, the app's events and minutes are extra, not the official notice.
2. Could the board ever have to hide words in a permanent public record, for example after a court order? (B-33)
3. Who is responsible when an alert is wrong, late or missing?
