# ScamShield

A local-first Windows tool that helps people take stock after a remote-access scam.
(The app's screen currently shows the name **SafeExit**.)

## The idea

Scammers often talk victims into installing screen-sharing apps. Afterwards, the victim may not know whether someone can still get in. ScamShield checks the PC, explains the results in plain words, and helps the user take the next step.

## What it does

- Finds known remote-access apps that are running
- Checks Windows Registry Run keys for those apps starting automatically
- Checks Defender real-time protection and Firewall status
- Gives a risk score
- Closes a detected app after the user confirms
- Creates incident reports and offers a recovery checklist for reporting to 1930 / cybercrime.gov.in

## How it works

```
Browser (HTML, CSS, JS)  <-->  Flask (app.py)  <-->  scanner.py  <-->  Windows
```

## Project structure

```
ScamShield/
├── app.py                    # Flask server, API routes, reports
├── scanner.py                # Process, startup and security checks
├── requirements.txt          # Python packages
├── .gitignore
├── templates/
│   └── index.html            # Main page
└── static/
    ├── app.js                # Scan, results, close and report actions
    ├── style.css             # Main styling
    ├── incident_drafter.js   # Drafts incident write-ups
    ├── incident_drafter.css
    ├── portal_checklist.js   # 1930 / portal checklist
    └── portal_checklist.css
```

## Run it (Windows)

```
python -m venv venv
.\venv\Scripts\python -m pip install -r requirements.txt
.\venv\Scripts\python app.py
```

Then open http://127.0.0.1:5000. Running the terminal as Administrator may be needed to close some apps.

## Limitations

ScamShield is a triage aid, not an antivirus. It does not remove malware. It matches apps by process name, so renamed files can be missed, and it does not check services or scheduled tasks.
