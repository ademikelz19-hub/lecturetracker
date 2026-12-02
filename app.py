# ==============================================================================
# ACADEMIC COUNTDOWN TRACKER - PYTHON FLASK WEB SERVER (VERCEL READY)
# Simple, beginner-friendly Flask backend for undergraduate group defense.
# Every single line has a clear comment explaining what it does and why.
# ==============================================================================

# Imports the Flask web framework, HTML template renderer, request reader, and Response builder
from flask import Flask, render_template, request, Response
# Imports datetime and timedelta to parse event dates and calculate alarm/UTC times
from datetime import datetime, timedelta

# Creates the Flask application instance; Vercel automatically looks for this 'app' variable
app = Flask(__name__)

# ==============================================================================
# HELPER FUNCTION: format_ics_timestamp
# WHAT IT DOES: Formats a Python datetime object into standard iCalendar UTC format
# WHY IT IS NEEDED: Android and iPhone Calendar apps require YYYYMMDDTHHMMSSZ format
# ==============================================================================
def format_ics_timestamp(dt_obj):
    # Converts the datetime object into a compact UTC string ending with 'Z'
    return dt_obj.strftime("%Y%m%dT%H%M%SZ")

# ==============================================================================
# ROUTE: home (GET /)
# WHAT IT DOES: Serves the main Academic Countdown Tracker webpage
# WHY IT IS NEEDED: Loads templates/index.html when a student visits the website URL
# ==============================================================================
@app.route("/")
def home():
    # Renders and returns the HTML page from the templates folder
    return render_template("index.html")

# ==============================================================================
# ROUTE: download_alarm (GET or POST /download-alarm)
# WHAT IT DOES: Receives event details and returns an inline .ics calendar file
# WHY IT IS NEEDED: Lets Python generate a calendar file that opens Apple/Google Calendar directly
# ==============================================================================
@app.route("/download-alarm", methods=["GET", "POST"])
def download_alarm():
    # Reads data from JSON body for POST requests, or from URL query parameters for GET requests
    if request.method == "POST":
        data = request.get_json() or {}
    else:
        data = request.args

    # Returns a 400 Bad Request error if no event data was provided
    if not data:
        return Response("Missing event data", status=400)

    # Extracts each event field safely with default fallbacks
    item_id = str(data.get("id", "1"))
    category = str(data.get("category", "Lecture"))
    title = str(data.get("title", "Academic Event"))
    venue = str(data.get("venue", "")).strip()
    date_str = str(data.get("date", ""))
    time_str = str(data.get("time", ""))
    # Reads browser timezone offset in minutes so UTC conversion matches the user's phone clock
    tz_offset_minutes = int(data.get("tzOffsetMinutes", 0))

    # Validates that both date and time were provided
    if not date_str or not time_str:
        return Response("Date and time are required", status=400)

    # Parses the local date and time string into a Python datetime object
    try:
        local_start = datetime.strptime(date_str + " " + time_str, "%Y-%m-%d %H:%M")
    except ValueError:
        return Response("Invalid date or time format", status=400)

    # Converts local time to UTC by adding the browser's timezone offset
    utc_start = local_start + timedelta(minutes=tz_offset_minutes)
    # Sets event duration to 1 hour (60 minutes) after the start time
    utc_end = utc_start + timedelta(hours=1)
    # Gets the current UTC time for the required DTSTAMP field
    utc_now = datetime.utcnow()

    # Formats all three timestamps into standard iCalendar strings
    dt_start = format_ics_timestamp(utc_start)
    dt_end = format_ics_timestamp(utc_end)
    dt_stamp = format_ics_timestamp(utc_now)

    # Uses a default label if venue was left blank
    location_text = venue if venue else "Not specified"
    # Builds the calendar event title including its category
    summary_text = "[" + category + "] " + title
    # Builds the calendar event description
    description_text = "Academic Countdown Tracker Reminder - Category: " + category

    # Builds the standard iCalendar (.ics) file lines with two VALARM phone triggers:
    # 1) 15 minutes before (-PT15M) and 2) At the exact start/due time (-PT0M)
    ics_lines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Academic Countdown Tracker//Python Flask//EN",
        "BEGIN:VEVENT",
        "UID:" + item_id + "@academictracker.local",
        "DTSTAMP:" + dt_stamp,
        "DTSTART:" + dt_start,
        "DTEND:" + dt_end,
        "SUMMARY:" + summary_text,
        "DESCRIPTION:" + description_text,
        "LOCATION:" + location_text,
        "BEGIN:VALARM",
        "TRIGGER:-PT15M",
        "ACTION:DISPLAY",
        "DESCRIPTION:Starting Soon (15 mins): " + summary_text,
        "END:VALARM",
        "BEGIN:VALARM",
        "TRIGGER:-PT0M",
        "ACTION:DISPLAY",
        "DESCRIPTION:Time is UP: " + summary_text,
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR"
    ]

    # Joins all lines using CRLF (\r\n) line endings required by the iCalendar standard
    ics_content = "\r\n".join(ics_lines)
    # Creates a clean filename for the downloaded .ics file
    filename = category.lower() + "-alarm-" + date_str + ".ics"

    # Returns the .ics text inline so iPhone Safari opens Apple Calendar directly instead of saving to Files
    return Response(
        ics_content,
        mimetype="text/calendar; charset=utf-8",
        headers={"Content-Disposition": "inline; filename=" + filename}
    )

# Runs the Flask development server when this script is executed directly on a laptop
if __name__ == "__main__":
    # Starts the local web server with debug mode enabled for easy testing
    app.run(debug=True)
