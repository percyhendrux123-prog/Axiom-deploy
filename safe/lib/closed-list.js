// Made from RULES.json by scripts/build.mjs. Do not edit by hand.
// The only results the tools may show.
export const RESULTS = {
  "check": {
    "stopOne": {
      "tone": "stop",
      "says": "Stop. This has a serious warning sign."
    },
    "stop": {
      "tone": "stop",
      "says": "Stop. This has {n} warning signs."
    },
    "cautionOne": {
      "tone": "caution",
      "says": "Be careful. One warning sign."
    },
    "caution": {
      "tone": "caution",
      "says": "Be careful. {n} warning signs."
    },
    "none": {
      "tone": "none",
      "says": "No warning signs found.",
      "note": "That does not prove it is safe. These rules catch common tricks, not every trick."
    },
    "unknown": {
      "tone": "caution",
      "says": "Couldn't check this.",
      "note": "This is not a yes or a no."
    }
  },
  "photo": {
    "gps": {
      "tone": "stop",
      "says": "This file carries the place it was taken. Anyone who gets the file can find that spot. It also has:"
    },
    "details": {
      "tone": "caution",
      "says": "This file carries details you might not want to share:"
    },
    "none": {
      "tone": "none",
      "says": "No hidden location, date or camera details were found in this file.",
      "note": "That does not mean the photo is safe to post. Check what's in view too."
    },
    "copyClean": {
      "tone": "none",
      "says": "Checked: the copy has no hidden location, date or camera details{covered}.",
      "note": "That does not mean the photo is safe to post. Check what's in view too."
    },
    "copyDirty": {
      "tone": "stop",
      "says": "Something hidden is still in the copy, so it was not saved. Please don't post this photo; try again in another browser."
    },
    "unknown": {
      "tone": "caution",
      "says": "Couldn't check this.",
      "note": "Don't post this photo until you have a checked copy."
    }
  },
  "pause": {
    "saved": {
      "tone": "none",
      "says": "Saved on this phone. Nothing was sent anywhere."
    },
    "notSaved": {
      "tone": "caution",
      "says": "This browser would not save it (private mode?). Print the card instead."
    },
    "deleted": {
      "tone": "none",
      "says": "Deleted from this phone."
    },
    "badNumber": {
      "tone": "caution",
      "says": "Not saved yet. Row {row} needs a phone number, like 225 555 0100."
    },
    "unknown": {
      "tone": "caution",
      "says": "Couldn't check this.",
      "note": "This browser did not confirm it was deleted. Clear this site's data in your browser settings."
    }
  },
  "memory": {
    "flagged": {
      "tone": "caution",
      "says": "{n} to review."
    },
    "flaggedPartly": {
      "tone": "caution",
      "says": "{n} to review. Couldn't check some of the other lines."
    },
    "none": {
      "tone": "none",
      "says": "No common instruction phrases found.",
      "note": "That doesn’t mean the entries are safe."
    },
    "empty": {
      "tone": "none",
      "says": "Paste at least one entry to check."
    },
    "unknown": {
      "tone": "caution",
      "says": "Couldn't check this.",
      "note": "Treat these entries as unchecked and read them yourself."
    }
  },
  "keys": {
    "foundOne": {
      "tone": "caution",
      "says": "Showing 1 possible matching line."
    },
    "found": {
      "tone": "caution",
      "says": "Showing {n} possible matching lines."
    },
    "nonePartly": {
      "tone": "caution",
      "says": "Couldn't check {n} of these files. No matches in the rest.",
      "note": "That doesn’t mean the files are safe."
    },
    "none": {
      "tone": "none",
      "says": "No matches in the text checked.",
      "note": "That doesn’t mean the files are safe."
    },
    "unknown": {
      "tone": "caution",
      "says": "Couldn't check this.",
      "note": "Treat these files as unchecked."
    }
  },
  "package": {
    "missing": {
      "tone": "stop",
      "says": "Not found on the public registry"
    },
    "lookalike": {
      "tone": "stop",
      "says": "Possible lookalike"
    },
    "careful": {
      "tone": "caution",
      "says": "Found — check before installing"
    },
    "none": {
      "tone": "none",
      "says": "Found — not verified safe"
    },
    "partly": {
      "tone": "caution",
      "says": "Found — couldn't check the rest"
    },
    "unknown": {
      "tone": "caution",
      "says": "Couldn't check this.",
      "note": "No clear answer came back from the public registry."
    }
  },
  "exposure": {
    "present": {
      "tone": "none",
      "says": "Present"
    },
    "missing": {
      "tone": "caution",
      "says": "Missing"
    },
    "review": {
      "tone": "caution",
      "says": "Needs review"
    },
    "noMail": {
      "tone": "none",
      "says": "No incoming mail"
    },
    "noName": {
      "tone": "caution",
      "says": "Name not found"
    },
    "noAlias": {
      "tone": "caution",
      "says": "Alias target not found"
    },
    "device": {
      "tone": "caution",
      "says": "Possible device or network name"
    },
    "email": {
      "tone": "caution",
      "says": "Visible email domain"
    },
    "noEmail": {
      "tone": "none",
      "says": "None flagged in this sample"
    },
    "sample": {
      "tone": "none",
      "says": "Checked sample"
    },
    "partial": {
      "tone": "caution",
      "says": "Partial sample"
    },
    "noRepos": {
      "tone": "none",
      "says": "No repos sampled"
    },
    "headers": {
      "tone": "none",
      "says": "Checked response"
    },
    "none": {
      "tone": "none",
      "says": "No fixes flagged in the usable results.",
      "note": "This is not a safety verdict."
    },
    "noEmailPartly": {
      "tone": "caution",
      "says": "None flagged in the part checked"
    },
    "nonePartly": {
      "tone": "caution",
      "says": "No fixes flagged in what was checked. Couldn't check the rest.",
      "note": "This is not a safety verdict."
    },
    "partly": {
      "tone": "caution",
      "says": "Couldn't check everything."
    },
    "unknown": {
      "tone": "caution",
      "says": "Couldn't check this.",
      "note": "There is not enough information to suggest fixes."
    }
  }
};
