# Tomorrow's Eve

A minimalistic productivity app built with Expo and Supabase that suppors iOS, Android, and the web. Every night, there is a reflection period that the user can set where they reflect on their day by answering a yes or no question on whether or not they feel satisfied about how their day went, writing a reflection message on their day, and writing what they wish to accomplish the following day. During the day, they can see the message that they left for themselves the previous day.

### Core ideas
- The app is intentionally strict. You should not be able to edit historical data or your current day's message.
- The user can remain entirely anonymous, but the data will only stick to their device. They can create an account if they choose.
- There will be no streak system.
- Historical data will handle all scenarios: days with both a message and a reflection, days without a message but with a reflection, days with a message but without a reflection, and completely empty entries.
- The app is intentionally minimalistic. The intention is to not overcrowd the app with unnecessary features and settings.

### Future ideas
- An AI agent that reads user's entries and can provide feedback.
- A system where users can send each other encouraging messages anonymously. This will be optional and on a per message basis.
