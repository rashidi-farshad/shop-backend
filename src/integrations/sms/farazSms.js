import { appConfig } from "../../config/appConfig.js";

const API_URL = "https://api.iranpayamak.com/ws/v1/sms/pattern";

export const sendOtpSms = async (phone, otp) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Api-Key": appConfig.farazSms.apiKey,
    },
    body: JSON.stringify({
      code: appConfig.farazSms.patternCode,
      attributes: {
        code: otp,
      },
      recipient: phone,
      line_number: appConfig.farazSms.lineNumber,
      number_format: "english",
    }),
    signal: AbortSignal.timeout(10000),
  });

  const result = await response.json().catch(() => null);

  if (!response.ok || result?.status !== "success") {
    throw new Error("FarazSMS could not send the OTP.");
  }

  return result;
};
