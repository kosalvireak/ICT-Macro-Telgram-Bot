# ICT Macro Telegram Bot
 
Get a Telegram message the moment an **ICT macro** window starts, with times shown in **GMT+7**. Built with Google Apps Script, so there is no server to run or pay for.
 
> **Disclaimer:** This project is a timing alert tool, not trading advice. ICT concepts are widely discussed but not independently validated. Test any rule on your own data before relying on it.
 
## What it does
 
- Sends a Telegram alert when each macro window opens
- Shows the window in both **GMT+7** and **New York** time
- Handles US daylight saving automatically
- Skips weekends (New York days)
- Avoids duplicate alerts and tolerates short trigger delays
- Optional lead time, for example a heads-up 2 minutes before the window
 
## Example alert
 
```
⏰ ICT Macro: NY AM 1
🕐 Mon 20:50 – 21:10 (GMT+7)
🗽 08:50 – 09:10 New York
```

![image_preview](https://github.com/kosalvireak/ICT-Macro-Telgram-Bot/blob/main/TelegramBotPreview.png?raw=true)
 
## Default macro windows
 
Macros are stored in New York time and converted at runtime. The GMT+7 columns below show how the offset changes with US daylight saving.
 
| Macro     | New York      | GMT+7 (US winter, EST) | GMT+7 (US summer, EDT) |
|-----------|---------------|------------------------|------------------------|
| London 1  | 02:33 – 03:00 | 14:33 – 15:00          | 13:33 – 14:00          |
| London 2  | 04:03 – 04:30 | 16:03 – 16:30          | 15:03 – 15:30          |
| NY AM 1   | 08:50 – 09:10 | 20:50 – 21:10          | 19:50 – 20:10          |
| NY AM 2   | 09:50 – 10:10 | 21:50 – 22:10          | 20:50 – 21:10          |
| NY AM 3   | 10:50 – 11:10 | 22:50 – 23:10          | 21:50 – 22:10          |
| NY Lunch  | 11:50 – 12:10 | 23:50 – 00:10 (+1)     | 22:50 – 23:10          |
| NY PM 1   | 13:10 – 13:40 | 01:10 – 01:40 (+1)     | 00:10 – 00:40 (+1)     |
| NY PM 2   | 14:50 – 15:10 | 02:50 – 03:10 (+1)     | 01:50 – 02:10 (+1)     |
| Last Hour | 15:15 – 15:45 | 03:15 – 03:45 (+1)     | 02:15 – 02:45 (+1)     |
 
`(+1)` means the next calendar day in GMT+7. Weekends are skipped by **New York** day, so Friday's late sessions arrive early Saturday morning in GMT+7.
 
The exact minutes vary slightly between sources, so edit the list to match your own notes.
 
## How it works
 
Apps Script's one-off scheduled triggers can drift by several minutes. Instead, this project installs a trigger that runs `checkMacros()` **every minute**. Each run converts the current time to New York time and checks whether a macro starts now. If nothing matches it exits immediately.
 
A `LAST_SENT` script property stops the same macro from being sent twice.
 
## Setup
 
### 1. Create the Telegram bot
 
1. Open **@BotFather** in Telegram and send `/newbot`.
2. Choose a name and a username ending in `bot`.
3. Copy the **bot token**.
 
### 2. Get your chat ID
 
1. Open your new bot and press **Start**, then send any message.
2. Visit `https://api.telegram.org/bot<YOUR_TOKEN>/getUpdates` in a browser.
3. Copy the number from `"chat":{"id": ...}`.
 
### 3. Create the Apps Script project
 
1. Go to [script.google.com](https://script.google.com) and click **New project**.
2. Replace the contents of `Code.gs` with the `Code.gs` file from this repo.
3. Open **Project Settings** (gear icon) and, under **Script Properties**, add:
 
   | Property            | Value              |
   |---------------------|--------------------|
   | `TELEGRAM_TOKEN`    | your bot token     |
   | `TELEGRAM_CHAT_ID`  | your chat ID       |
 
   Never hard-code the token or commit it to Git.
 
### 4. Authorize and test
 
1. Select `testTelegram` in the function dropdown and click **Run**.
2. Approve the permissions (**Review permissions → Advanced → Go to project → Allow**). The warning appears because it is your own unverified project.
3. You should receive "✅ ICT macro bot is connected." in Telegram.
 
### 5. Check the schedule
 
Run `previewSchedule` and open the **Execution log**. It prints today's macros converted to GMT+7.
 
### 6. Turn it on
 
Run `installTrigger` once. In the **Triggers** page (clock icon) you should see one time-driven trigger for `checkMacros`, running every minute.
 
Optional: edit the trigger and set **Failure notification settings** to get an email if a run fails.
 
## Configuration
 
Edit the constants at the top of `Code.gs`:
 
| Constant         | Default           | Description                                          |
|------------------|-------------------|------------------------------------------------------|
| `NY_TZ`          | `America/New_York`| Time zone the macros are defined in                  |
| `LOCAL_TZ`       | `Asia/Bangkok`    | Your time zone for display (GMT+7, no DST)           |
| `LEAD_MINUTES`   | `0`               | Send the alert this many minutes before the window   |
| `GRACE_MINUTES`  | `3`               | How late a delayed trigger run may still send        |
| `MACROS`         | see file          | List of `{ name, start, end }` in New York time      |
 
To use a different local time zone, change `LOCAL_TZ` to any [IANA time zone](https://en.wikipedia.org/wiki/List_of_tz_database_time_zones) and update the "GMT+7" label in `buildMessage_`.
 
## Testing a real alert
 
Temporarily add a macro a few minutes ahead of the current **New York** time:
 
```javascript
{ name: 'TEST', start: '14:07', end: '14:20' },
```
 
Save, wait for the time, and confirm the Telegram message arrives. Remove the entry afterwards. The **Executions** page shows every run and any errors.
 
## Helper functions
 
| Function          | Purpose                                              |
|-------------------|------------------------------------------------------|
| `testTelegram`    | Sends a test message                                 |
| `previewSchedule` | Logs today's macros in GMT+7                         |
| `installTrigger`  | Installs the every-minute trigger (replaces old one) |
| `removeTrigger`   | Stops the alerts                                     |
 
## Troubleshooting
 
- **No message from `testTelegram`:** check that both script properties are set, that you pressed Start on the bot, and read the error in the Execution log.
- **Alerts are missed:** look at the **Executions** page for gaps or errors. If a trigger run is sometimes delayed, raise `GRACE_MINUTES`.
- **Alerts an hour off:** make sure `NY_TZ` is `America/New_York`. The script handles daylight saving by itself, so do not hard-code offsets.
- **Nothing on weekends:** this is intentional. Remove the `dow >= 6` check in `checkMacros` to change it.
 
## Quotas
 
The every-minute trigger uses only a few minutes of runtime per day, which fits within the free Apps Script limits for personal accounts (90 minutes of trigger runtime per day).
 
## Project structure
 
```
.
├── Code.gs    # Apps Script source
└── README.md
```
 
## Security
 
- Keep the bot token in Script Properties only.
- If the token leaks, send `/revoke` to @BotFather and update `TELEGRAM_TOKEN`.
 
