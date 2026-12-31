PORT ?= 8000
URL := http://127.0.0.1:$(PORT)

.PHONY: sync-content test

# Push the DEFAULT_* content arrays from app.js up to Firestore (same as the
# admin console's "Sync Content to Cloud" button, run from the terminal).
sync-content:
	npm run seed-content

# Serve the app locally and open it in the browser so it can be tested
# against the real Firebase project.
test:
	@echo "Serving app at $(URL)"
	@( sleep 1; \
	   xdg-open "$(URL)" >/dev/null 2>&1 \
	   || wslview "$(URL)" >/dev/null 2>&1 \
	   || open "$(URL)" >/dev/null 2>&1 \
	   || echo "Could not auto-open a browser — open $(URL) manually"; \
	   echo "Opened $(URL) in the browser" ) &
	python3 -m http.server $(PORT)
