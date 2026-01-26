import { create } from 'xmlbuilder2';

interface ILionheartSession {
  data: {
    summary: {
      estimatedCalories: number;
      points: number;
      heartrate: {
        average: number;
        max: number;
      };
    };
    graph: {
      timeSeries: Array<{
        type: string;
        minute: number;
        bpm?: { max: number };
      }>;
    };
    workout: {
      name: string;
      description: string;
      type: { name: string };
    };
    studio: {
      name: string;
    };
    classInfo: {
      timestamp: number;
      durationInMinutes: number;
    };
  };
}

function convertWorkoutTypeToActivity(workoutType: string): string {
  return 'Other';
}

/**
 * Fetches the workout data from the Lionheart Session API.
*/
export async function fetchLionheartSession(): Promise<ILionheartSession> {
  const CLASS_DATE = process.env.F45_CLASS_DATE;
  const STUDIO_CODE = process.env.F45_STUDIO_CODE || 'ln9e';
  const USER_ID = process.env.F45_USER_ID || '11152732';
  const LIONHEART_SERIAL_NUMBER = process.env.F45_LIONHEART_SERIAL_NUMBER || '309400';
  let CLASS_TIME = process.env.F45_CLASS_TIME || '0500';

  if (CLASS_TIME) {
    CLASS_TIME = CLASS_TIME.replace(":", "");
  }

  try {
    const url = `https://api.lionheart.f45.com/v3/sessions/${CLASS_DATE}_${CLASS_TIME}:studio:${STUDIO_CODE}:serial:${LIONHEART_SERIAL_NUMBER}?user_id=${USER_ID}`;
    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(
        `Error fetching data from Lionheart API: ${response.statusText}`
      );
    }

    const data = (await response.json()) as ILionheartSession;

    return data;
  } catch (error) {
    console.error(`Failed to fetch data from Lionheart API: ${error} ❌`);
    throw error
  }
}

/**
 * Reformats the fetched data as a TCX file.
 */
export function generateTcx(res: ILionheartSession): string {
  try {
    const { summary, graph, workout } = res.data;
    const startTime = new Date(res.data.classInfo.timestamp * 1000);

    const root = create({ version: "1.0" })
      .ele("TrainingCenterDatabase", {
        xmlns: "http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2",
      })
      .ele("Activities")
      .ele("Activity", { Sport: convertWorkoutTypeToActivity(workout.type.name) })
      .ele("Id")
      .txt(startTime.toISOString())
      .up()
      .ele("Lap", { StartTime: startTime.toISOString() })
      .ele("TotalTimeSeconds")
      .txt((res.data.classInfo.durationInMinutes * 60).toString())
      .up()
      .ele("DistanceMeters")
      .txt("0")
      .up()
      .ele("Calories")
      .txt(summary.estimatedCalories.toString())
      .up()
      .ele("AverageHeartRateBpm")
      .ele("Value")
      .txt(summary.heartrate.average.toString())
      .up()
      .up()
      .ele("MaximumHeartRateBpm")
      .ele("Value")
      .txt(summary.heartrate.max.toString())
      .up()
      .up()
      .ele("Intensity")
      .txt("Active")
      .up()
      .ele("TriggerMethod")
      .txt("Manual")
      .up()
      .ele("Track");

    graph.timeSeries.forEach((entry) => {
      if (entry.type === "recordedBpm") {
        const timePoint = new Date(startTime.getTime() + entry.minute * 60000);
        if (entry.bpm) {
          root
            .ele("Trackpoint")
            .ele("Time")
            .txt(timePoint.toISOString())
            .up()
            .ele("HeartRateBpm")
            .ele("Value")
            .txt(entry.bpm.max.toString())
            .up()
            .up();
        }
      }
    });

    return root.end({ prettyPrint: true });
  } catch (error) {
    console.error(`Error generating TCX file: ${error} ❌`);
    throw error;
  }
}