import { env } from "../../config/env.js";

const API_URL = "https://api.iranpayamak.com/ws/v1/sms/pattern";

export const sendOtpSms = async (phone, otp) => {
  const response = await fetch(API_URL, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      "Api-Key": config.farazSms.apiKey,
    },
    body: JSON.stringify({
      code: config.farazSms.patternCode,
      attributes: {
        code: otp,
      },
      recipient: phone,
      line_number: config.farazSms.lineNumber,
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
