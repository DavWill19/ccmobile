/**
 * Deep linking config for Crew Coin
 */
import * as Linking from "expo-linking";

export default {
  prefixes: [
    Linking.createURL("/"),
    "crewcoin://",
    "https://crewcoin.app",
    "https://www.crewcoin.app",
  ],
  config: {
    screens: {
      Login: "login",
      Signup: "signup",
      Settings: "settings",
      History: "history",
      Send: "send",
      Props: "props",
      Purchases: "purchases",
      Root: {
        screens: {
          "My Wallet": {
            screens: {
              Wallet: "wallet",
            },
          },
          Announcements: {
            screens: {
              Announcements1: "announcements",
            },
          },
          Store: {
            screens: {
              Store1: "store",
            },
          },
          Account: {
            screens: {
              Account: "account",
            },
          },
        },
      },
      NotFound: "*",
    },
  },
};
