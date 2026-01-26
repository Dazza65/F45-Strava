import * as fs from 'fs';
import * as path from 'path';
import 'dotenv/config';
import { fetchLionheartSession, generateTcx } from './CreateTCX';
import { getAccessToken, uploadTcxFile } from './UploadToStrava';

const OUTPUT_DIR = './output';

// Ensure output directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR);
}

interface UploadWorkoutOptions {
  classDate: string;
  classTime?: string;
  studioCode?: string;
  userId?: string;
  lionheartSerialNumber?: string;
  workoutName?: string;
  workoutDescription?: string;
}

async function uploadWorkout(options: UploadWorkoutOptions) {
  const {
    classDate,
    classTime,
    studioCode,
    userId,
    lionheartSerialNumber,
    workoutName,
    workoutDescription,
  } = options;

  // Convert date format if needed (YYYYMMDD -> YYYY-MM-DD)
  let formattedDate = classDate;
  if (classDate.length === 8 && !classDate.includes('-')) {
    formattedDate = `${classDate.slice(0, 4)}-${classDate.slice(4, 6)}-${classDate.slice(6, 8)}`;
  }

  // Set environment variables for CreateTCX
  process.env.F45_CLASS_DATE = formattedDate;
  if (classTime) process.env.F45_CLASS_TIME = classTime;
  if (studioCode) process.env.F45_STUDIO_CODE = studioCode;
  if (userId) process.env.F45_USER_ID = userId;
  if (lionheartSerialNumber) process.env.F45_LIONHEART_SERIAL_NUMBER = lionheartSerialNumber;

  try {
    // Fetch workout data
    console.log('Fetching workout data...');
    const sessionData = await fetchLionheartSession();

    // Generate TCX
    console.log('Generating TCX file...');
    const tcxContent = generateTcx(sessionData);
    const tcxFilePath = path.join(OUTPUT_DIR, `workout_${classDate}.tcx`);
    fs.writeFileSync(tcxFilePath, tcxContent);

    // Get Strava access token
    console.log('Getting Strava access token...');
    const { access_token } = await getAccessToken();

    // Upload to Strava
    console.log('Uploading to Strava...');
    const activityName = workoutName || `${sessionData.data.studio.name} - ${sessionData.data.workout.name}`;
    const defaultDescription = `${sessionData.data.workout.description}\nClass Score: ${sessionData.data.summary.points}`;
    const uploadResult = await uploadTcxFile(access_token, tcxFilePath, {
      name: activityName,
      description: workoutDescription || defaultDescription,
      data_type: 'tcx',
    });

    console.log('Upload successful! ✅', uploadResult);

    // Clean up TCX file
    fs.unlinkSync(tcxFilePath);

    return uploadResult;
  } catch (error) {
    console.error('Failed to upload workout:', error);
    throw error;
  }
}

// CLI usage
if (require.main === module) {
  const args = process.argv.slice(2);
  const npmScript = process.env.npm_lifecycle_event;
  const isCreateTcxMode = npmScript === 'create-tcx';
  const isFetchJsonMode = npmScript === 'fetch-json';
  
  const classDate = args[0];

  if (!classDate || classDate.startsWith('--')) {
    console.error('Usage: npm run upload <classDate> [classTime] [studioCode] [userId] [lionheartSerialNumber]');
    console.error('   or: npm run create-tcx <classDate> [classTime] [studioCode] [userId] [lionheartSerialNumber]');
    console.error('   or: npm run fetch-json <classDate> [classTime] [studioCode] [userId] [lionheartSerialNumber]');
    process.exit(1);
  }

  if (isFetchJsonMode) {
    // Just fetch and save JSON
    process.env.F45_CLASS_DATE = args[0];
    if (args[1]) process.env.F45_CLASS_TIME = args[1];
    if (args[2]) process.env.F45_STUDIO_CODE = args[2];
    if (args[3]) process.env.F45_USER_ID = args[3];
    if (args[4]) process.env.F45_LIONHEART_SERIAL_NUMBER = args[4];

    let formattedDate = args[0];
    if (formattedDate.length === 8 && !formattedDate.includes('-')) {
      formattedDate = `${formattedDate.slice(0, 4)}-${formattedDate.slice(4, 6)}-${formattedDate.slice(6, 8)}`;
    }
    process.env.F45_CLASS_DATE = formattedDate;

    (async () => {
      console.log('Fetching workout data...');
      const sessionData = await fetchLionheartSession();
      const jsonFilePath = path.join(OUTPUT_DIR, `workout_${args[0]}.json`);
      fs.writeFileSync(jsonFilePath, JSON.stringify(sessionData, null, 2));
      console.log(`✅ JSON file created: ${jsonFilePath}`);
    })();
  } else if (isCreateTcxMode) {
    // Just create TCX file
    process.env.F45_CLASS_DATE = args[0];
    if (args[1]) process.env.F45_CLASS_TIME = args[1];
    if (args[2]) process.env.F45_STUDIO_CODE = args[2];
    if (args[3]) process.env.F45_USER_ID = args[3];
    if (args[4]) process.env.F45_LIONHEART_SERIAL_NUMBER = args[4];

    let formattedDate = args[0];
    if (formattedDate.length === 8 && !formattedDate.includes('-')) {
      formattedDate = `${formattedDate.slice(0, 4)}-${formattedDate.slice(4, 6)}-${formattedDate.slice(6, 8)}`;
    }
    process.env.F45_CLASS_DATE = formattedDate;

    (async () => {
      console.log('Fetching workout data...');
      const sessionData = await fetchLionheartSession();
      console.log('Generating TCX file...');
      const tcxContent = generateTcx(sessionData);
      const tcxFilePath = path.join(OUTPUT_DIR, `workout_${args[0]}.tcx`);
      fs.writeFileSync(tcxFilePath, tcxContent);
      console.log(`✅ TCX file created: ${tcxFilePath}`);
    })();
  } else {
    uploadWorkout({
      classDate: args[0],
      classTime: args[1],
      studioCode: args[2],
      userId: args[3],
      lionheartSerialNumber: args[4],
    });
  }
}

export { uploadWorkout };
