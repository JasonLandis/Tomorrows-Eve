# Tomorrow's Eve

A minimalistic productivity app built with Expo and Supabase that suppors iOS, Android, and the web. Every night, the user enters a message describing what they wish to achieve the following day. The next day, they see that message when they open the app. Towards night time, they reflect on whether they achieved the goals they set for themselves by answering yes or no and leaving a reflection message. Users can view their historic data as well.

### Core ideas
- The app is intentionally strict. You should not be able to edit historical data or your current day's message.
- The user can remain entirely anonymous, but the data will only stick to their device. They can create an account if they choose.
- There will be no streak system.
- Historical data will only pull the latest 2 weeks. An additional 2 weeks will be pulled if the user scrolls down.

### Future ideas
- An AI agent that reads user's entries and can provide feedback.
- A system where users can send each other encouraging messages anonymously. This will be optional and on a per message basis.
