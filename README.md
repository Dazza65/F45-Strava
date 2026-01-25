# F45 to Strava Workout Uploader

A TypeScript utility that fetches workout data from the F45 Lionheart API, converts it to TCX format, and uploads it to Strava with full heart rate data.

## Features

- Fetch workout data from F45 Lionheart API
- Generate TCX files with heart rate time-series data
- Upload workouts directly to Strava
- OAuth authentication flow for Strava
- Multiple output modes (JSON, TCX, or direct upload)

## Prerequisites

- Node.js installed
- F45 Lionheart account with workout data
- Strava account
- Strava API application credentials

## Installation

1. Clone the repository
2. Install dependencies:
```bash
npm install
```

3. Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

4. Configure your `.env` file with F45 and Strava credentials

## Configuration

### F45 Settings

Add these to your `.env` file:

```env
F45_CLASS_DATE=2026-01-23
F45_CLASS_TIME=0500
F45_STUDIO_CODE=ln9e
F45_USER_ID=11152732
F45_LIONHEART_SERIAL_NUMBER=309400
```

### Strava API Setup

1. Create a Strava API application at https://www.strava.com/settings/api
2. Set Authorization Callback Domain to `localhost`
3. Add your credentials to `.env`:

```env
STRAVA_CLIENT_ID=your_client_id
STRAVA_CLIENT_SECRET=your_client_secret
```

4. Run the authorization flow:
```bash
npm run auth
```

5. Follow the browser prompt to authorize the app
6. Copy the `STRAVA_REFRESH_TOKEN` displayed and add it to your `.env` file

## Usage

### Commands

#### 1. Authorize with Strava
```bash
npm run auth
```
Opens a browser for Strava OAuth authorization. Run this once to get your refresh token.

#### 2. Fetch JSON Data Only
```bash
npm run fetch-json <date> [time] [studio] [userId] [serialNumber]
```
Fetches workout data from F45 and saves it as JSON in the `output/` directory.

**Example:**
```bash
npm run fetch-json 20260123
npm run fetch-json 20260123 0900 ln9e 11152732 309400
```

**Output:** `output/workout_20260123.json`

#### 3. Create TCX File Only
```bash
npm run create-tcx <date> [time] [studio] [userId] [serialNumber]
```
Fetches workout data, converts to TCX format, and saves to `output/` directory without uploading.

**Example:**
```bash
npm run create-tcx 20260123
```

**Output:** `output/workout_20260123.tcx`

#### 4. Upload to Strava
```bash
npm run upload <date> [time] [studio] [userId] [serialNumber]
```
Fetches workout data, generates TCX, and uploads directly to Strava.

**Example:**
```bash
npm run upload 20260123
npm run upload 20260123 1800
```

#### 5. Check Upload Status
```bash
npm run check <upload_id>
```
Checks the status of a Strava upload and displays the activity URL when ready.

**Example:**
```bash
npm run check 18272559412
```

### Parameters

| Parameter | Required | Default | Description |
|-----------|----------|---------|-------------|
| `date` | Yes | - | Workout date in YYYYMMDD format |
| `time` | No | 0500 | Class time in HHMM format (24-hour) |
| `studio` | No | ln9e | F45 studio code |
| `userId` | No | 11152732 | F45 user ID |
| `serialNumber` | No | 309400 | Lionheart device serial number |

## Data Mapping: F45 JSON to Strava TCX

The utility converts F45 Lionheart session data to TCX format compatible with Strava. Here's how the data is mapped:

### Activity Metadata

| F45 JSON Field | TCX Element | Description |
|----------------|-------------|-------------|
| `data.classInfo.timestamp` | `<Id>` and `<Lap StartTime>` | Workout start time (converted from Unix timestamp to ISO 8601) |
| `data.classInfo.durationInMinutes` | `<TotalTimeSeconds>` | Duration in seconds (minutes × 60) |
| `data.summary.estimatedCalories` | `<Calories>` | Total calories burned |
| `data.workout.type.name` | `<Activity Sport>` | Workout type (converted via `convertWorkoutTypeToActivity()`) |

### Heart Rate Data

| F45 JSON Field | TCX Element | Description |
|----------------|-------------|-------------|
| `data.summary.heartrate.average` | `<AverageHeartRateBpm><Value>` | Average heart rate for entire workout |
| `data.summary.heartrate.max` | `<MaximumHeartRateBpm><Value>` | Maximum heart rate reached |
| `data.graph.timeSeries[].bpm.max` | `<Trackpoint><HeartRateBpm><Value>` | Per-minute heart rate readings |
| `data.graph.timeSeries[].minute` | `<Trackpoint><Time>` | Timestamp for each heart rate reading (start time + minutes) |

### TCX Structure

```xml
<TrainingCenterDatabase>
  <Activities>
    <Activity Sport="Other">
      <Id>2026-01-23T05:00:00.000Z</Id>
      <Lap StartTime="2026-01-23T05:00:00.000Z">
        <TotalTimeSeconds>2700</TotalTimeSeconds>
        <DistanceMeters>0</DistanceMeters>
        <Calories>450</Calories>
        <AverageHeartRateBpm><Value>145</Value></AverageHeartRateBpm>
        <MaximumHeartRateBpm><Value>178</Value></MaximumHeartRateBpm>
        <Intensity>Active</Intensity>
        <TriggerMethod>Manual</TriggerMethod>
        <Track>
          <Trackpoint>
            <Time>2026-01-23T05:00:00.000Z</Time>
            <HeartRateBpm><Value>120</Value></HeartRateBpm>
          </Trackpoint>
          <!-- More trackpoints for each minute -->
        </Track>
      </Lap>
    </Activity>
  </Activities>
</TrainingCenterDatabase>
```

### Data Processing Notes

1. **Time Conversion**: F45 timestamps are Unix epoch seconds, converted to ISO 8601 format for TCX
2. **Heart Rate Sampling**: Only `recordedBpm` entries from the time series are included
3. **Distance**: Set to 0 as F45 workouts are typically stationary
4. **Intensity**: Always set to "Active"
5. **Trigger Method**: Always set to "Manual"
6. **Sport Type**: Mapped from F45 workout type name (e.g., "hybrid", "cardio") to Strava activity types

## File Structure

```
.
├── CreateTCX.ts           # Fetches F45 data and generates TCX
├── UploadToStrava.ts      # Handles Strava OAuth and upload
├── UploadWorkout.ts       # Main CLI entry point
├── StravaAuth.ts          # OAuth authorization flow
├── CheckUpload.ts         # Check upload status
├── output/                # Generated JSON and TCX files
├── .env                   # Configuration (not in git)
└── package.json           # Dependencies and scripts
```

## Troubleshooting

### "Authorization Error: activity:write_permission missing"
Run `npm run auth` again to re-authorize with the correct scope.

### "Duplicate activity" error
Strava detects duplicates based on file content and timestamp. Delete the existing activity or upload a different workout date.

### "Bad Request" from F45 API
- Verify the date format is YYYYMMDD
- Check that you have a workout on that date
- Confirm your F45 credentials in `.env`

### Upload stuck in "processing"
Wait 5-10 seconds, then check status:
```bash
npm run check <upload_id>
```

## License

ISC
