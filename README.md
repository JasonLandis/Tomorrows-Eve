# Tomorrows-Eve

This is a minimalistic productivity app. The idea is that every night, the user will enter some message on what they wish to achieve the following day. On the following day, they will see the message they input the previous day when they open the app. Towards night time, they can reflect on whether or not they achieved the goals they set for themselves. They can do this by inputting yes or no, as well as leaving another message.

Database:
- users (may be able to use apple or google accounts?)
	- user_id (auto-generated int)
	- email - string
	- password_hash - hash
- data
	- user_id - int
	- day - date
	- message_for_tomorrow - string
	- reflection_message - string
	- satisfied - bool