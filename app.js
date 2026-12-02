// ==============================================================================
// ACADEMIC COUNTDOWN TRACKER - JAVASCRIPT APPLICATION SCRIPT
// Plain, beginner-friendly vanilla JavaScript designed for undergraduate defense.
// Every single line has a clear comment explaining what it does and why.
// ==============================================================================

// Global Array: Stores all academic countdown item objects in memory
var academicItems = [];

// Global Timer Variable: Holds the timeout ID for auto-hiding toast messages
var toastTimeoutId = null;

// DOM Element: Reference to the form used to add new academic events
var trackerForm = document.getElementById("trackerForm");

// DOM Element: Reference to the category select dropdown in the add form
var categoryInput = document.getElementById("categoryInput");

// DOM Element: Reference to the course code / event title input box
var titleInput = document.getElementById("titleInput");

// DOM Element: Reference to the optional venue / submission portal input box
var venueInput = document.getElementById("venueInput");

// DOM Element: Reference to the date picker input field
var dateInput = document.getElementById("dateInput");

// DOM Element: Reference to the time picker input field
var timeInput = document.getElementById("timeInput");

// DOM Element: Reference to the red error banner inside the form
var formErrorMessage = document.getElementById("formErrorMessage");

// DOM Element: Reference to the green toast notification banner at the top
var toastBanner = document.getElementById("toastBanner");

// DOM Element: Reference to the search box for filtering by course or title
var searchInput = document.getElementById("searchInput");

// DOM Element: Reference to the category filter dropdown
var categoryFilter = document.getElementById("categoryFilter");

// DOM Element: Reference to the status filter dropdown
var statusFilter = document.getElementById("statusFilter");

// DOM Element: Reference to the button that tests the browser audio chime
var testSoundBtn = document.getElementById("testSoundBtn");

// DOM Element: Reference to the button that clears all saved items
var clearAllBtn = document.getElementById("clearAllBtn");

// DOM Element: Reference to the text showing how many items are currently visible
var counterSummary = document.getElementById("counterSummary");

// DOM Element: Reference to the container where countdown cards are injected
var countdownList = document.getElementById("countdownList");

// DOM Element: Reference to the Total Items stat counter at the top
var statTotal = document.getElementById("statTotal");

// DOM Element: Reference to the Upcoming stat counter at the top
var statUpcoming = document.getElementById("statUpcoming");

// DOM Element: Reference to the Starting Soon stat counter at the top
var statSoon = document.getElementById("statSoon");

// DOM Element: Reference to the Passed stat counter at the top
var statPassed = document.getElementById("statPassed");

// Constant: Key name used to save and read items from browser localStorage
var STORAGE_KEY = "academic_countdown_tracker_data";

// ==============================================================================
// FUNCTION: showToastMessage
// WHAT IT DOES: Displays a temporary friendly banner message to the user
// WHY IT IS NEEDED: Gives clear feedback without interrupting with popup alerts
// ==============================================================================
function showToastMessage(messageText) {
    // Sets the text content of the toast banner
    toastBanner.textContent = messageText;
    // Makes the toast banner visible on screen
    toastBanner.style.display = "block";
    // Clears any existing hide timer so rapid clicks reset the 4-second countdown
    if (toastTimeoutId !== null) {
        clearTimeout(toastTimeoutId);
    }
    // Automatically hides the toast banner after 4000 milliseconds (4 seconds)
    toastTimeoutId = setTimeout(function() {
        toastBanner.style.display = "none";
    }, 4000);
}

// ==============================================================================
// FUNCTION: escapeHtml
// WHAT IT DOES: Converts special HTML characters into safe text entities
// WHY IT IS NEEDED: Prevents user-typed symbols like '<' or '&' from breaking cards
// ==============================================================================
function escapeHtml(text) {
    // Returns empty string if input is missing
    if (!text) {
        return "";
    }
    // Replaces ampersands, angle brackets, and quotes with safe HTML entities
    return String(text)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

// ==============================================================================
// FUNCTION: playNotificationSound
// WHAT IT DOES: Plays a two-tone bell chime using the browser's Web Audio API
// WHY IT IS NEEDED: Alerts students audibly when an active countdown hits zero
// ==============================================================================
function playNotificationSound() {
    try {
        // Gets the standard or webkit-prefixed AudioContext constructor
        var AudioContextClass = window.AudioContext || window.webkitAudioContext;
        // Exits safely if the browser does not support Web Audio
        if (!AudioContextClass) {
            return;
        }
        // Creates an audio context to generate sound waves
        var audioContext = new AudioContextClass();

        // First chime tone (A5 note at 880 Hz)
        var oscillator1 = audioContext.createOscillator();
        // Volume controller for the first tone
        var gainNode1 = audioContext.createGain();
        // Sets smooth sine wave shape
        oscillator1.type = "sine";
        // Sets pitch to 880 Hz
        oscillator1.frequency.setValueAtTime(880, audioContext.currentTime);
        // Starts at gentle 20% volume
        gainNode1.gain.setValueAtTime(0.2, audioContext.currentTime);
        // Fades volume down smoothly over 0.4 seconds
        gainNode1.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.4);
        // Connects tone generator to volume controller
        oscillator1.connect(gainNode1);
        // Connects volume controller to device speakers
        gainNode1.connect(audioContext.destination);
        // Starts playing the first tone right now
        oscillator1.start(audioContext.currentTime);
        // Stops the first tone after 0.4 seconds
        oscillator1.stop(audioContext.currentTime + 0.4);

        // Second chime tone (C#6 note at 1108.73 Hz) played slightly after the first
        var oscillator2 = audioContext.createOscillator();
        // Volume controller for the second tone
        var gainNode2 = audioContext.createGain();
        // Sets smooth sine wave shape
        oscillator2.type = "sine";
        // Sets pitch to 1108.73 Hz starting 0.15 seconds later
        oscillator2.frequency.setValueAtTime(1108.73, audioContext.currentTime + 0.15);
        // Sets volume to 25% for the second chime note
        gainNode2.gain.setValueAtTime(0.25, audioContext.currentTime + 0.15);
        // Fades volume down smoothly by 0.75 seconds
        gainNode2.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + 0.75);
        // Connects second tone generator to its volume controller
        oscillator2.connect(gainNode2);
        // Connects second volume controller to device speakers
        gainNode2.connect(audioContext.destination);
        // Starts second tone 0.15 seconds after the first
        oscillator2.start(audioContext.currentTime + 0.15);
        // Stops second tone at 0.75 seconds
        oscillator2.stop(audioContext.currentTime + 0.75);
    } catch (error) {
        // Logs error to console without crashing the app if audio is blocked
        console.log("Audio notification error:", error);
    }
}

// ==============================================================================
// FUNCTION: formatICSDate
// WHAT IT DOES: Formats a JavaScript Date object into UTC iCalendar format (YYYYMMDDTHHMMSSZ)
// WHY IT IS NEEDED: Phone Calendar apps require this exact timestamp format in .ics files
// ==============================================================================
function formatICSDate(dateObj) {
    // Gets 4-digit UTC year
    var year = dateObj.getUTCFullYear();
    // Gets UTC month (0-11, so we add 1) and pads to 2 digits
    var month = formatTwoDigits(dateObj.getUTCMonth() + 1);
    // Gets UTC day of month and pads to 2 digits
    var day = formatTwoDigits(dateObj.getUTCDate());
    // Gets UTC hours and pads to 2 digits
    var hours = formatTwoDigits(dateObj.getUTCHours());
    // Gets UTC minutes and pads to 2 digits
    var minutes = formatTwoDigits(dateObj.getUTCMinutes());
    // Gets UTC seconds and pads to 2 digits
    var seconds = formatTwoDigits(dateObj.getUTCSeconds());
    // Combines all parts into standard iCalendar UTC string
    return "" + year + month + day + "T" + hours + minutes + seconds + "Z";
}

// ==============================================================================
// FUNCTION: downloadPhoneAlarmICS
// WHAT IT DOES: Builds an .ics calendar file with built-in phone alarms (VALARM)
// WHY IT IS NEEDED: Lets students add the event to their phone's native Calendar alarm
// ==============================================================================
function downloadPhoneAlarmICS(item) {
    // Combines item date and time into a local Date object
    var startDate = new Date(item.date + "T" + item.time + ":00");
    // Sets default event duration to 1 hour (3,600,000 ms) after start time
    var endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
    // Gets current timestamp for DTSTAMP required by iCalendar specification
    var nowDate = new Date();

    // Formats start, end, and creation timestamps for the .ics file
    var dtStart = formatICSDate(startDate);
    var dtEnd = formatICSDate(endDate);
    var dtStamp = formatICSDate(nowDate);

    // Sets venue text or default placeholder
    var locationText = item.venue ? item.venue : "Not specified";
    // Builds event summary title including category (e.g. "[Examination] CSC 201")
    var summaryText = "[" + item.category + "] " + item.title;
    // Builds description text for the phone calendar entry
    var descriptionText = "Academic Countdown Tracker Reminder - Category: " + item.category;

    // Constructs standard iCalendar (.ics) file lines with two VALARM triggers:
    // 1) 30 minutes before (-PT30M) and 2) At the exact start/due time (PT0M)
    var icsLines = [
        "BEGIN:VCALENDAR",
        "VERSION:2.0",
        "PRODID:-//Academic Countdown Tracker//Student App//EN",
        "BEGIN:VEVENT",
        "UID:" + item.id + "@academictracker.local",
        "DTSTAMP:" + dtStamp,
        "DTSTART:" + dtStart,
        "DTEND:" + dtEnd,
        "SUMMARY:" + summaryText,
        "DESCRIPTION:" + descriptionText,
        "LOCATION:" + locationText,
        "BEGIN:VALARM",
        "TRIGGER:-PT30M",
        "ACTION:DISPLAY",
        "DESCRIPTION:Starting Soon (30 mins): " + summaryText,
        "END:VALARM",
        "BEGIN:VALARM",
        "TRIGGER:PT0M",
        "ACTION:DISPLAY",
        "DESCRIPTION:Time is UP: " + summaryText,
        "END:VALARM",
        "END:VEVENT",
        "END:VCALENDAR"
    ];

    // Joins all lines using standard CRLF line breaks required by .ics files
    var icsContent = icsLines.join("\r\n");

    // Creates a downloadable Blob object containing the calendar text
    var blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    // Creates a temporary object URL pointing to the Blob in memory
    var downloadUrl = URL.createObjectURL(blob);

    // Creates a hidden anchor link element to trigger the file download
    var tempLink = document.createElement("a");
    // Points the link to our generated .ics file URL
    tempLink.href = downloadUrl;
    // Sets a clean filename for the downloaded reminder
    tempLink.download = item.category.toLowerCase() + "-alarm-" + item.date + ".ics";
    // Appends link briefly to document body
    document.body.appendChild(tempLink);
    // Programmatically clicks the link to start the download
    tempLink.click();
    // Removes the temporary link from the document
    document.body.removeChild(tempLink);
    // Frees memory used by the temporary URL
    URL.revokeObjectURL(downloadUrl);

    // Shows a friendly confirmation toast telling the student what to do next
    showToastMessage("Phone alarm file downloaded! Open the .ics file to save the alert to your phone's Calendar.");
}

// ==============================================================================
// FUNCTION: loadItemsFromLocalStorage
// WHAT IT DOES: Reads saved JSON string from browser localStorage into academicItems
// WHY IT IS NEEDED: Restores saved events when refreshing or reopening the browser
// ==============================================================================
function loadItemsFromLocalStorage() {
    // Reads the raw JSON string stored under our key
    var savedData = localStorage.getItem(STORAGE_KEY);
    // Checks if data was found in storage
    if (savedData !== null) {
        // Parses the JSON string back into a JavaScript array
        academicItems = JSON.parse(savedData);
    } else {
        // Starts with an empty array if nothing was saved yet
        academicItems = [];
    }
}

// ==============================================================================
// FUNCTION: saveItemsToLocalStorage
// WHAT IT DOES: Converts academicItems array to JSON and writes it to localStorage
// WHY IT IS NEEDED: Saves additions, deletions, and alert flags permanently on device
// ==============================================================================
function saveItemsToLocalStorage() {
    // Converts JavaScript array into a JSON text string
    var jsonString = JSON.stringify(academicItems);
    // Saves the JSON text into localStorage
    localStorage.setItem(STORAGE_KEY, jsonString);
}

// ==============================================================================
// FUNCTION: formatTwoDigits
// WHAT IT DOES: Adds a leading zero to numbers below 10 (e.g. 7 becomes "07")
// WHY IT IS NEEDED: Keeps digital timer boxes uniform in width
// ==============================================================================
function formatTwoDigits(number) {
    // Checks if number is a single digit
    if (number < 10) {
        // Prepends "0" string
        return "0" + number;
    }
    // Converts two-digit (or larger) number to string
    return "" + number;
}

// ==============================================================================
// FUNCTION: calculateCountdownInfo
// WHAT IT DOES: Calculates remaining days, hours, minutes, seconds, and status
// WHY IT IS NEEDED: Powers the live 4-box digital countdown and status badges
// ==============================================================================
function calculateCountdownInfo(dateString, timeString) {
    // Builds ISO datetime string (YYYY-MM-DDTHH:MM:00)
    var fullDateTimeString = dateString + "T" + timeString + ":00";
    // Creates Date object for the target event time
    var targetDate = new Date(fullDateTimeString);
    // Creates Date object for the current moment
    var currentDate = new Date();
    // Finds difference in milliseconds
    var differenceMs = targetDate.getTime() - currentDate.getTime();

    // Default status and time unit values
    var status = "Upcoming";
    var days = 0;
    var hours = 0;
    var minutes = 0;
    var seconds = 0;

    // Checks if the target time has already passed
    if (differenceMs <= 0) {
        // Marks item as Passed
        status = "Passed";
    } else {
        // 30 minutes in milliseconds (30 * 60 * 1000)
        var thirtyMinutesMs = 30 * 60 * 1000;
        // Flags events within 30 minutes as Starting Soon
        if (differenceMs <= thirtyMinutesMs) {
            status = "Starting Soon";
        } else {
            status = "Upcoming";
        }

        // Calculates full days remaining
        days = Math.floor(differenceMs / (1000 * 60 * 60 * 24));
        // Calculates remaining hours after days
        hours = Math.floor((differenceMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        // Calculates remaining minutes after hours
        minutes = Math.floor((differenceMs % (1000 * 60 * 60)) / (1000 * 60));
        // Calculates remaining seconds after minutes
        seconds = Math.floor((differenceMs % (1000 * 60)) / 1000);
    }

    // Returns structured countdown object for rendering
    return {
        status: status,
        days: formatTwoDigits(days),
        hours: formatTwoDigits(hours),
        minutes: formatTwoDigits(minutes),
        seconds: formatTwoDigits(seconds),
        differenceMs: differenceMs
    };
}

// ==============================================================================
// FUNCTION: renderCountdownList
// WHAT IT DOES: Updates summary stats, filters items, and renders all cards
// WHY IT IS NEEDED: Keeps the entire dashboard accurate every single second
// ==============================================================================
function renderCountdownList() {
    // Reads selected category filter
    var selectedCategory = categoryFilter.value;
    // Reads selected status filter
    var selectedStatus = statusFilter.value;
    // Reads lowercase trimmed search keyword
    var searchKeyword = searchInput.value.trim().toLowerCase();

    // Clears existing cards from the list container
    countdownList.innerHTML = "";

    // Counters for the top summary stat cards
    var totalCount = academicItems.length;
    var upcomingCount = 0;
    var soonCount = 0;
    var passedCount = 0;

    // Counter for how many cards match the active filters
    var visibleItemCount = 0;
    // Tracks if any item's alert flag changed during this tick
    var stateChanged = false;

    // Loops through every saved item
    for (var i = 0; i < academicItems.length; i++) {
        // Current item object
        var item = academicItems[i];
        // Calculates live countdown info for this item
        var info = calculateCountdownInfo(item.date, item.time);

        // Updates top summary stat counts based on item's live status
        if (info.status === "Upcoming") {
            upcomingCount = upcomingCount + 1;
        } else if (info.status === "Starting Soon") {
            soonCount = soonCount + 1;
        } else if (info.status === "Passed") {
            passedCount = passedCount + 1;
        }

        // Audio Alert Check: Plays chime once when an active item reaches zero
        if (info.differenceMs <= 0 && item.hasAlerted !== true) {
            // Only plays chime if it expired within the last 10 seconds while tab was open
            if (info.differenceMs > -10000) {
                playNotificationSound();
                showToastMessage("Time is UP for: " + item.title + " (" + item.category + ")");
            }
            // Marks item so chime does not repeat every second
            item.hasAlerted = true;
            stateChanged = true;
        }

        // Checks Category filter match
        var matchesCategory = (selectedCategory === "All" || selectedCategory === item.category);
        // Checks Status filter match
        var matchesStatus = (selectedStatus === "All" || selectedStatus === info.status);
        // Checks Search keyword match against title or venue
        var matchesSearch = true;
        if (searchKeyword !== "") {
            var titleLower = item.title.toLowerCase();
            var venueLower = item.venue ? item.venue.toLowerCase() : "";
            // Uses simple indexOf check to see if keyword appears in title or venue
            if (titleLower.indexOf(searchKeyword) === -1 && venueLower.indexOf(searchKeyword) === -1) {
                matchesSearch = false;
            }
        }

        // Only builds and displays the card if all three filters match
        if (matchesCategory && matchesStatus && matchesSearch) {
            visibleItemCount = visibleItemCount + 1;

            // Creates outer card div
            var card = document.createElement("div");
            // Base card class
            card.className = "countdown-card";

            // Adds category-specific left border class
            if (item.category === "Lecture") {
                card.classList.add("card-lecture");
            } else if (item.category === "Test") {
                card.classList.add("card-test");
            } else if (item.category === "Examination") {
                card.classList.add("card-examination");
            } else if (item.category === "Assignment") {
                card.classList.add("card-assignment");
            }

            // Adds urgent highlight class if Starting Soon
            if (info.status === "Starting Soon") {
                card.classList.add("card-urgent");
            }

            // Selects badge CSS class for category pill
            var categoryBadgeClass = "badge-lecture";
            if (item.category === "Test") {
                categoryBadgeClass = "badge-test";
            } else if (item.category === "Examination") {
                categoryBadgeClass = "badge-examination";
            } else if (item.category === "Assignment") {
                categoryBadgeClass = "badge-assignment";
            }

            // Selects badge CSS class for status pill
            var statusBadgeClass = "status-upcoming";
            if (info.status === "Starting Soon") {
                statusBadgeClass = "status-soon";
            } else if (info.status === "Passed") {
                statusBadgeClass = "status-passed";
            }

            // Formats venue text safely
            var venueDisplay = "Venue / Portal: Not specified";
            if (item.venue && item.venue.trim() !== "") {
                venueDisplay = "Venue / Portal: " + escapeHtml(item.venue);
            }

            // Uses "Due Date" for Assignments and "Scheduled" for Lectures/Tests/Exams
            var datePrefix = (item.category === "Assignment") ? "Due Date: " : "Scheduled: ";
            var scheduleDisplay = datePrefix + escapeHtml(item.date) + " at " + escapeHtml(item.time);

            // Builds either the 4-box digital timer or the Passed banner
            var timerSectionHtml = "";
            if (info.status === "Passed") {
                timerSectionHtml = '<div class="passed-banner">Deadline / Event has passed</div>';
            } else {
                timerSectionHtml =
                    '<div class="countdown-boxes">' +
                        '<div class="time-box"><span class="time-num">' + info.days + '</span><span class="time-unit">Days</span></div>' +
                        '<div class="time-box"><span class="time-num">' + info.hours + '</span><span class="time-unit">Hrs</span></div>' +
                        '<div class="time-box"><span class="time-num">' + info.minutes + '</span><span class="time-unit">Min</span></div>' +
                        '<div class="time-box"><span class="time-num">' + info.seconds + '</span><span class="time-unit">Sec</span></div>' +
                    '</div>';
            }

            // Only shows "Set Phone Alarm" button for events that have not passed yet
            var alarmButtonHtml = "";
            if (info.status !== "Passed") {
                alarmButtonHtml = '<button type="button" class="alarm-item-btn" data-id="' + item.id + '" title="Download calendar reminder with phone alarm">Set Phone Alarm</button>';
            }

            // Assembles full card HTML
            card.innerHTML =
                '<div class="card-header">' +
                    '<span class="category-badge ' + categoryBadgeClass + '">' + escapeHtml(item.category) + '</span>' +
                    '<span class="status-badge ' + statusBadgeClass + '">' + info.status + '</span>' +
                '</div>' +
                '<div class="card-body">' +
                    '<h3 class="card-title">' + escapeHtml(item.title) + '</h3>' +
                    '<p class="card-meta">' + venueDisplay + '</p>' +
                    '<p class="card-meta">' + scheduleDisplay + '</p>' +
                '</div>' +
                timerSectionHtml +
                '<div class="card-footer">' +
                    alarmButtonHtml +
                    '<button type="button" class="delete-item-btn" data-id="' + item.id + '">Delete</button>' +
                '</div>';

            // Adds completed card to the page
            countdownList.appendChild(card);
        }
    }

    // Persists any alert-state changes to localStorage
    if (stateChanged) {
        saveItemsToLocalStorage();
    }

    // Updates the 4 top stat cards
    statTotal.textContent = totalCount;
    statUpcoming.textContent = upcomingCount;
    statSoon.textContent = soonCount;
    statPassed.textContent = passedCount;

    // Updates the filter counter text
    counterSummary.textContent = "Showing " + visibleItemCount + " of " + totalCount + " event(s)";

    // Shows a helpful empty-state message if no cards are displayed
    if (visibleItemCount === 0) {
        var emptyBox = document.createElement("div");
        emptyBox.className = "empty-state";
        if (totalCount === 0) {
            emptyBox.innerHTML =
                '<p class="empty-state-title">No academic countdowns yet</p>' +
                '<p class="empty-state-sub">Use the form above to add your next Lecture, Test, Exam, or Assignment deadline.</p>';
        } else {
            emptyBox.innerHTML =
                '<p class="empty-state-title">No matching items found</p>' +
                '<p class="empty-state-sub">Try clearing your search box or changing the Category / Status filters.</p>';
        }
        countdownList.appendChild(emptyBox);
    }

    // Attaches click handlers to all rendered Phone Alarm and Delete buttons
    attachCardButtonListeners();
}

// ==============================================================================
// FUNCTION: attachCardButtonListeners
// WHAT IT DOES: Connects click events to every Set Phone Alarm and Delete button
// WHY IT IS NEEDED: Buttons are re-created on render, so listeners must be re-bound
// ==============================================================================
function attachCardButtonListeners() {
    // Finds all Delete buttons currently in the DOM
    var deleteButtons = document.querySelectorAll(".delete-item-btn");
    // Loops through each Delete button
    for (var i = 0; i < deleteButtons.length; i++) {
        deleteButtons[i].addEventListener("click", handleDeleteButtonClick);
    }

    // Finds all Set Phone Alarm buttons currently in the DOM
    var alarmButtons = document.querySelectorAll(".alarm-item-btn");
    // Loops through each Set Phone Alarm button
    for (var j = 0; j < alarmButtons.length; j++) {
        alarmButtons[j].addEventListener("click", handleAlarmButtonClick);
    }
}

// ==============================================================================
// FUNCTION: handleAlarmButtonClick
// WHAT IT DOES: Finds the clicked item by ID and downloads its .ics phone alarm
// WHY IT IS NEEDED: Lets students add any countdown directly to their phone's alarm/calendar
// ==============================================================================
function handleAlarmButtonClick(event) {
    // Reads the item's unique ID from the button's data-id attribute
    var targetId = event.target.getAttribute("data-id");
    // Searches academicItems array for the matching item
    for (var i = 0; i < academicItems.length; i++) {
        if (String(academicItems[i].id) === String(targetId)) {
            // Generates and downloads the .ics phone reminder file
            downloadPhoneAlarmICS(academicItems[i]);
            return;
        }
    }
}

// ==============================================================================
// FUNCTION: handleDeleteButtonClick
// WHAT IT DOES: Confirms deletion and removes the selected item
// WHY IT IS NEEDED: Prevents accidental deletion while keeping cleanup easy
// ==============================================================================
function handleDeleteButtonClick(event) {
    // Reads the item ID stored on the clicked Delete button
    var itemIdToDelete = event.target.getAttribute("data-id");
    // Prompts user to confirm
    var confirmDelete = confirm("Are you sure you want to delete this countdown item?");
    // Proceeds only if confirmed
    if (confirmDelete === true) {
        removeItemById(itemIdToDelete);
        showToastMessage("Countdown item deleted.");
    }
}

// ==============================================================================
// FUNCTION: removeItemById
// WHAT IT DOES: Filters out the item matching targetId and saves updated list
// WHY IT IS NEEDED: Updates memory, localStorage, and UI together
// ==============================================================================
function removeItemById(targetId) {
    // Creates a fresh array for remaining items
    var updatedItems = [];
    // Copies all items except the one being deleted
    for (var i = 0; i < academicItems.length; i++) {
        if (String(academicItems[i].id) !== String(targetId)) {
            updatedItems.push(academicItems[i]);
        }
    }
    // Replaces global array
    academicItems = updatedItems;
    // Saves to localStorage
    saveItemsToLocalStorage();
    // Re-renders the list immediately
    renderCountdownList();
}

// ==============================================================================
// FUNCTION: setDefaultDateToday
// WHAT IT DOES: Sets the date picker's default value to today's date
// WHY IT IS NEEDED: Saves students from scrolling through months when adding today's events
// ==============================================================================
function setDefaultDateToday() {
    // Gets current date
    var now = new Date();
    // Formats YYYY-MM-DD
    var todayFormatted = now.getFullYear() + "-" +
                         formatTwoDigits(now.getMonth() + 1) + "-" +
                         formatTwoDigits(now.getDate());
    // Sets dateInput value
    dateInput.value = todayFormatted;
}

// ==============================================================================
// FUNCTION: handleFormSubmit
// WHAT IT DOES: Validates inputs, adds the new event, saves, and resets the form
// WHY IT IS NEEDED: Creates a reliable single source of truth for new countdowns
// ==============================================================================
function handleFormSubmit(event) {
    // Stops default browser page reload
    event.preventDefault();

    // Hides previous error message
    formErrorMessage.style.display = "none";
    formErrorMessage.textContent = "";

    // Reads and trims form field values
    var categoryValue = categoryInput.value.trim();
    var titleValue = titleInput.value.trim();
    var venueValue = venueInput.value.trim();
    var dateValue = dateInput.value;
    var timeValue = timeInput.value;

    // Validation 1: Category required
    if (categoryValue === "") {
        formErrorMessage.textContent = "Please select a category (Lecture, Test, Examination, or Assignment).";
        formErrorMessage.style.display = "block";
        return;
    }

    // Validation 2: Title required
    if (titleValue === "") {
        formErrorMessage.textContent = "Please enter a course code or event/assignment title.";
        formErrorMessage.style.display = "block";
        return;
    }

    // Validation 3: Date required
    if (dateValue === "") {
        formErrorMessage.textContent = "Please select a valid date or due date.";
        formErrorMessage.style.display = "block";
        return;
    }

    // Validation 4: Time required
    if (timeValue === "") {
        formErrorMessage.textContent = "Please select a valid start time or due time.";
        formErrorMessage.style.display = "block";
        return;
    }

    // Checks if the new event is already in the past
    var checkInfo = calculateCountdownInfo(dateValue, timeValue);
    var initialAlertState = (checkInfo.differenceMs <= 0);

    // Creates new event object
    var newItem = {
        id: Date.now(),
        category: categoryValue,
        title: titleValue,
        venue: venueValue,
        date: dateValue,
        time: timeValue,
        hasAlerted: initialAlertState
    };

    // Inserts new item at the top of the list
    academicItems.unshift(newItem);
    // Persists to localStorage
    saveItemsToLocalStorage();
    // Refreshes dashboard
    renderCountdownList();
    // Resets form inputs and restores today's date as default
    trackerForm.reset();
    setDefaultDateToday();

    // Shows friendly confirmation banner
    showToastMessage(categoryValue + " added! Tap 'Set Phone Alarm' on the card to save it to your phone.");
}

// ==============================================================================
// FUNCTION: handleClearAll
// WHAT IT DOES: Confirms and clears all saved countdown items
// WHY IT IS NEEDED: Lets students reset their tracker cleanly at end of semester
// ==============================================================================
function handleClearAll() {
    // Alerts if list is already empty
    if (academicItems.length === 0) {
        showToastMessage("There are no countdown items to clear.");
        return;
    }

    // Confirms before wiping everything
    var confirmed = confirm("Are you sure you want to clear ALL academic countdown items? This cannot be undone.");
    if (confirmed === true) {
        academicItems = [];
        saveItemsToLocalStorage();
        renderCountdownList();
        showToastMessage("All countdown items cleared.");
    }
}

// ==============================================================================
// INITIALIZATION & EVENT LISTENERS
// WHAT IT DOES: Loads saved data, sets defaults, wires listeners, starts 1s timer
// WHY IT IS NEEDED: Starts the application cleanly once HTML is ready
// ==============================================================================

// Runs when the HTML document has finished loading
document.addEventListener("DOMContentLoaded", function() {
    // Loads saved items from localStorage
    loadItemsFromLocalStorage();
    // Sets today's date in the date picker
    setDefaultDateToday();
    // Renders the initial cards and stats
    renderCountdownList();
    // Updates countdown timers every 1000 milliseconds (1 second)
    setInterval(renderCountdownList, 1000);
});

// Listens for form submission
trackerForm.addEventListener("submit", handleFormSubmit);

// Listens for typing in the search box
searchInput.addEventListener("input", renderCountdownList);

// Listens for Category dropdown changes
categoryFilter.addEventListener("change", renderCountdownList);

// Listens for Status dropdown changes
statusFilter.addEventListener("change", renderCountdownList);

// Listens for Test Audio Chime button click
testSoundBtn.addEventListener("click", function() {
    playNotificationSound();
    showToastMessage("Playing test audio chime!");
});

// Listens for Clear All button click
clearAllBtn.addEventListener("click", handleClearAll);
