# Saving Scheme app v1.1

## Run (testing in Expo Go)
npm install
npx expo install --fix        # matches every package to SDK 54
npx expo start -c

Edit src/config/config.js -> BASE_URL (your server). Hash the citizen list: npm run hash

## Build the real APK (encryption + smaller app)
npm i -g eas-cli && eas login
eas build -p android --profile preview      # safe build: SQLCipher + R8 shrinking
eas build -p android --profile optimized    # adds experimental tree shaking (test it before release)

## Good to know
* SQLCipher (encrypted database) and R8/resource shrinking only work in the built APK, NOT in Expo Go.
  Settings > Security shows whether encryption is active.
* GPS works offline: Location must be ON, internet is not needed.
* Swipe right = back, swipe left = forward. Both can be switched off in Settings.
* Unfinished beneficiary / ASPC forms are saved as drafts and restored after the app is closed.
* Media files are named benename_cnic.jpg and benename_cnic_vid.mp4, with metadata sent to the server.
* The database name changed (saving_secure.db): old test data from v1.0 is not carried over.
