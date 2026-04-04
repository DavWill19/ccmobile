import { StyleSheet, ImageBackground, RefreshControl, View, Dimensions, Alert } from "react-native";
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { NativeBaseProvider, Image, VStack, Stack, Box, Heading, Divider, Flex, HStack, Text, Center, PresenceTransition, Modal, Button, Badge } from 'native-base';
import { useIsFocused } from '@react-navigation/native';
import { useContext, useEffect, useCallback, useMemo } from "react";
import { useState } from "react";
import { UserContext } from "./UserContext";
import { ScrollView, TouchableOpacity } from "react-native-gesture-handler";
import * as SecureStore from 'expo-secure-store';
import { configureNotificationHandling, syncPushTokenWithBackend } from "../utils/notifications";
import { apiUrl } from "../utils/apiClient";
import * as expoImage from 'expo-image'; // Import expo-image
// import {
//   AdMobBanner,
//   AdMobInterstitial,
//   PublisherBanner,
//   AdMobRewarded
// } from 'react-native-admob'


function getBadgeProgress(value, target) {
  if (!target || target <= 0) return 100;
  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

function buildBadgeSummary(user, metrics = {}) {
  const history = Array.isArray(user?.history) ? user.history : [];
  const now = new Date();
  const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
  const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
  const cutoff = new Date(now.getTime() - THIRTY_DAYS_MS);
  const cutoff7 = new Date(now.getTime() - SEVEN_DAYS_MS);

  const earnedCoins = history
    .filter((item) => String(item?.action || '').toLowerCase().includes('received'))
    .reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);

  const purchases = history.filter((item) => String(item?.action || '').toLowerCase().includes('purchased')).length;

  const sentCoins = history
    .filter((item) => String(item?.action || '').toLowerCase().includes('sent'))
    .reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);

  const sentCoinsRecent = history
    .filter((item) => {
      const isSent = String(item?.action || '').toLowerCase().includes('sent');
      const d = new Date(item?.date || 0);
      return isSent && !Number.isNaN(d.getTime()) && d >= cutoff;
    })
    .reduce((sum, item) => sum + (Number(item?.amount) || 0), 0);

  const sentToCrew7DayCount = history.filter((item) => {
    const isSent = String(item?.action || '').toLowerCase().includes('sent');
    const d = new Date(item?.date || 0);
    return isSent && !Number.isNaN(d.getTime()) && d >= cutoff7;
  }).length;

  const activeDays = new Set(
    history
      .map((item) => item?.date)
      .filter(Boolean)
      .map((dateValue) => {
        const d = new Date(dateValue);
        if (Number.isNaN(d.getTime())) return null;
        return d.toISOString().slice(0, 10);
      })
      .filter(Boolean)
  ).size;

  const activeDaysRecent = new Set(
    history
      .map((item) => new Date(item?.date || 0))
      .filter((d) => !Number.isNaN(d.getTime()) && d >= cutoff)
      .map((d) => d.toISOString().slice(0, 10))
  ).size;

  const announcementsCount = Number(metrics?.announcementsCount) || 0;
  const storeItemsCount = Number(metrics?.storeItemsCount) || 0;
  const challengesCount = Number(metrics?.challengesCount) || 0;
  const announcementsRecentCount = Number(metrics?.announcementsRecentCount) || 0;
  const storeItemsRecentCount = Number(metrics?.storeItemsRecentCount) || 0;
  const challengesRecentCount = Number(metrics?.challengesRecentCount) || 0;
  const announcements7DayCount = Number(metrics?.announcements7DayCount) || 0;
  const challenges7DayCount = Number(metrics?.challenges7DayCount) || 0;
  const announcements7DayAvg = announcements7DayCount / 7;
  const challenges7DayAvg = challenges7DayCount / 7;

  const adminBadges = [
    {
      key: 'announcer',
      icon: 'megaphone-outline',
      title: 'Announcer',
      unlocked: announcements7DayAvg >= (1 / 7),
      progress: getBadgeProgress(announcements7DayCount, 1),
      progressLabel: announcements7DayCount >= 1 ? `Active (${announcements7DayAvg.toFixed(2)}/day, 7d)` : 'Post 1 announcement in 7d',
      info: 'Announcements keep your team informed and aligned on priorities.',
      impact: 'Frequent updates reduce confusion and increase daily motivation.',
    },
    {
      key: 'storeBuilder',
      icon: 'cube-outline',
      title: 'Store Builder',
      unlocked: storeItemsRecentCount >= 1,
      progress: getBadgeProgress(storeItemsRecentCount, 1),
      progressLabel: storeItemsRecentCount >= 1 ? 'Active (30d)' : 'Add 1 store item in 30d',
      info: 'A fresh reward store gives crew something meaningful to work toward.',
      impact: 'More reward variety improves engagement and repeat app usage.',
    },
    {
      key: 'challengeCreator',
      icon: 'trophy-outline',
      title: 'Challenge Creator',
      unlocked: challenges7DayAvg >= (1 / 7),
      progress: getBadgeProgress(challenges7DayCount, 1),
      progressLabel: challenges7DayCount >= 1 ? `Active (${challenges7DayAvg.toFixed(2)}/day, 7d)` : 'Add 1 challenge in 7d',
      info: 'Challenges define what good performance looks like for the team.',
      impact: 'Regular challenges create momentum and reinforce desired behaviors.',
    },
    {
      key: 'crewSponsor',
      icon: 'paper-plane-outline',
      title: 'Crew Sponsor',
      unlocked: sentToCrew7DayCount >= 1,
      progress: getBadgeProgress(sentToCrew7DayCount, 1),
      progressLabel: sentToCrew7DayCount >= 1 ? 'Sent to crew (7d)' : 'Send to 1 crew (7d)',
      info: 'Sending coins is immediate recognition for effort and results.',
      impact: 'Timely recognition boosts morale and encourages repeat performance.',
    },
    {
      key: 'consistentAdmin',
      icon: 'calendar-outline',
      title: 'Consistent Activity',
      unlocked: activeDaysRecent >= 7,
      progress: getBadgeProgress(activeDaysRecent, 7),
      progressLabel: `${Math.min(activeDaysRecent, 7)}/7 active days (30d)`,
      info: 'Consistency builds trust—small daily actions matter more than occasional big pushes.',
      impact: 'Steady admin activity keeps crew participation from dropping off.',
    },
  ];

  const crewBadges = [
    {
      key: 'coin100',
      icon: 'medal-outline',
      title: 'Coin Collector I',
      unlocked: earnedCoins >= 100,
      progress: getBadgeProgress(earnedCoins, 100),
      progressLabel: `${Math.min(earnedCoins, 100)}/100 coins earned`,
      info: 'This tracks early momentum and participation in the incentive program.',
      impact: 'Early wins build confidence and increase long-term engagement.',
    },
    {
      key: 'coin500',
      icon: 'trophy-outline',
      title: 'Coin Collector II',
      unlocked: earnedCoins >= 500,
      progress: getBadgeProgress(earnedCoins, 500),
      progressLabel: `${Math.min(earnedCoins, 500)}/500 coins earned`,
      info: 'This shows sustained high engagement over time.',
      impact: 'Long-term participation is a strong signal of a healthy motivation loop.',
    },
    {
      key: 'active7',
      icon: 'flame-outline',
      title: 'Consistent Crew',
      unlocked: activeDays >= 7,
      progress: getBadgeProgress(activeDays, 7),
      progressLabel: `${Math.min(activeDays, 7)}/7 active days`,
      info: 'Consistency means showing up and participating regularly.',
      impact: 'Habitual engagement increases team reliability and performance.',
    },
    {
      key: 'redeemer',
      icon: 'cart-outline',
      title: 'First Redeemer',
      unlocked: purchases >= 1,
      progress: getBadgeProgress(purchases, 1),
      progressLabel: purchases >= 1 ? 'Unlocked' : '0/1 redemptions',
      info: 'Redeeming rewards closes the loop between effort and tangible recognition.',
      impact: 'Visible redemptions prove the system works and motivate the whole team.',
    },
  ];

  const badges = user?.admin ? adminBadges : crewBadges;
  const unlocked = badges.filter((b) => b.unlocked);
  const nextBadge = badges.find((b) => !b.unlocked);
  const engagementLevel = Math.max(1, user?.admin ? unlocked.length : Math.floor((earnedCoins / 100) + (activeDays / 5) + (purchases * 2)));

  return {
    badges,
    unlockedCount: unlocked.length,
    nextBadge,
    engagementLevel,
    earnedCoins,
    activeDays,
    purchases,
    sentCoins,
    announcementsCount,
    storeItemsCount,
    challengesCount,
  };
}

export default function TabOneScreen({ route, navigation }) {
  const [userData, setUser] = useState([]);
  const [organization, setOrganization] = useState([]);
  const { value, setValue } = useContext(UserContext);
  const [refreshing, setRefreshing] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [showBadgeModal, setShowBadgeModal] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState(null);
  const [badgeMetrics, setBadgeMetrics] = useState({
    announcementsCount: 0,
    storeItemsCount: 0,
    challengesCount: 0,
    announcementsRecentCount: 0,
    storeItemsRecentCount: 0,
    challengesRecentCount: 0,
    announcements7DayCount: 0,
    challenges7DayCount: 0,
    propsLifetime: 0,
  });
  const isFocused = useIsFocused();
  const badgeSummary = useMemo(() => buildBadgeSummary(value, badgeMetrics), [value, badgeMetrics]);
  const badgeRows = useMemo(() => {
    const rows = [];
    for (let i = 0; i < badgeSummary.badges.length; i += 2) {
      rows.push(badgeSummary.badges.slice(i, i + 2));
    }
    return rows;
  }, [badgeSummary.badges]);

  function createMargin() {
    if (Dimensions.get("window").height > 900) {
      return 5;
    }
    else {
      return 0;
    }
  }
  function createPadding() {
    if (Dimensions.get("window").height > 900) {
      return 1;
    }
    else {
      return 0;
    }
  }
  function createWidth() {
    if (Dimensions.get("window").height > 900) {
      return 400;
    }
    else {
      return 365;
    }
  }
  function createHeight() {
    if (Dimensions.get("window").height > 900) {
      return 252;
    }
    else {
      return 230;
    }
  }
  const wait = (timeout) => {
    return new Promise(resolve => setTimeout(resolve, timeout));
  }


  const onRefresh = useCallback(() => {
    setRefreshing(true);
    wait(2000).then(() => setRefreshing(false),
      fetch(apiUrl(`/crewuser/${value.portalId}`), {
        method: "GET",
        headers: {
          authorization: "jwt",          Accept: "application/json",
          "Content-Type": "application/json",        },
      })
        .then(res => res.json())
        .then(res => {
          if (res) {
            setUser(res);
            let self = res.filter(user => user.username === value.username);
            let admin = res.filter(user => user.admin === true);
            setValue({ ...value, balance: self[0].balance, adminEmail: admin[0].username, organization: admin[0].organization });
            SecureStore.setItemAsync("adminEmail", admin[0].username);
            setOrganization(admin[0].organization);
            console.log(value.adminEmail)
          } else {
            Alert.alert(
              "Heads up",
              "Please check your internet connection and try again.",
              [

                { text: "OK", onPress: () => console.log("OK Pressed") }
              ]
            )
          }
        })
        .catch(err => {
          console.log(err);
        }
        )
    )
  })

    async function syncCurrentDevicePushToken(currentUser) {
    try {
      await syncPushTokenWithBackend(currentUser, setValue);
    } catch (err) {
      console.log("Push token sync failed:", err);
    }
  }

  useEffect(() => {
    configureNotificationHandling();

    if (isFocused) {
      fetch(apiUrl(`/crewuser/${value.portalId}`), {
        method: "GET",
        headers: {
          authorization: "jwt",          Accept: "application/json",
          "Content-Type": "application/json",        },
      })
        .then(res => res.json())
        .then(async (res) => {
          if (res) {
            setUser(res);
            let self = res.filter(user => user.username === value.username);
            let admin = res.filter(user => user.admin === true);
            const mergedUser = { ...self[0], adminEmail: admin[0].username, organization: admin[0].organization };
            setValue(mergedUser);
            SecureStore.setItemAsync("adminEmail", admin[0].username);
            setOrganization(admin[0].organization);

            await syncCurrentDevicePushToken(mergedUser);
          } else {
            Alert.alert(
              "Heads up",
              "Please check your internet connection and try again.",
              [
                { text: "OK", onPress: () => console.log("OK Pressed") }
              ]
            )
          }
        })
        .catch(err => {
          console.log(err);
        });
    }
  }, [isFocused])

  useEffect(() => {
    if (!isFocused || !value?.admin || !value?.portalId) return;

    const loadBadgeMetrics = async () => {
      try {
        const token = await SecureStore.getItemAsync('token');
        const headers = {
          authorization: token ? `bearer ${token}` : 'jwt',
          Accept: 'application/json',
          'Content-Type': 'application/json',
        };

        const [annRes, storeRes, earnRes] = await Promise.all([
          fetch(apiUrl(`/announcements/${value.portalId}`), { method: 'GET', headers }),
          fetch(apiUrl(`/store/${value.portalId}`), { method: 'GET', headers }),
          fetch(apiUrl(`/earn/${value.portalId}`), { method: 'GET', headers }),
        ]);

        const [annData, storeData, earnData] = await Promise.all([
          annRes.json().catch(() => ({})),
          storeRes.json().catch(() => ({})),
          earnRes.json().catch(() => ({})),
        ]);

        const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
        const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
        const cutoff30 = Date.now() - THIRTY_DAYS_MS;
        const cutoff7 = Date.now() - SEVEN_DAYS_MS;
        const countRecent = (items, cutoffMs) => (Array.isArray(items) ? items.filter((item) => {
          const d = new Date(item?.createdAt || item?.updatedAt || 0);
          return !Number.isNaN(d.getTime()) && d.getTime() >= cutoffMs;
        }).length : 0);

        const announcements = Array.isArray(annData?.announcements) ? annData.announcements : [];
        const prizes = Array.isArray(storeData?.prizes) ? storeData.prizes : [];
        const earn = Array.isArray(earnData?.earn) ? earnData.earn : [];

        setBadgeMetrics({
          announcementsCount: announcements.length,
          storeItemsCount: prizes.length,
          challengesCount: earn.length,
          announcementsRecentCount: countRecent(announcements, cutoff30),
          storeItemsRecentCount: countRecent(prizes, cutoff30),
          challengesRecentCount: countRecent(earn, cutoff30),
          announcements7DayCount: countRecent(announcements, cutoff7),
          challenges7DayCount: countRecent(earn, cutoff7),
          propsLifetime: Number(badgeMetrics?.propsLifetime || 0),
        });
      } catch (err) {
        console.log('Badge metrics load failed:', err);
      }
    };

    loadBadgeMetrics();
  }, [isFocused, value?.admin, value?.portalId]);

  useEffect(() => {
    if (!isFocused || !value?._id || !value?.portalId) return;

    const loadPropsLifetime = async () => {
      try {
        const token = await SecureStore.getItemAsync('token');
        const headers = {
          authorization: token ? `bearer ${token}` : 'jwt',
          Accept: 'application/json',
          'Content-Type': 'application/json',
        };

        const res = await fetch(apiUrl(`/props/totals/${value.portalId}`), { method: 'GET', headers });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.success) return;

        const me = (data.leaderboard || []).find((r) => String(r.userId) === String(value._id));
        setBadgeMetrics((prev) => ({
          ...prev,
          propsLifetime: Number(me?.lifetime || 0),
        }));
      } catch (err) {
        // silent fallback
      }
    };

    loadPropsLifetime();
  }, [isFocused, value?._id, value?.portalId]);
  useEffect(() => {
    const identity = value?._id || value?.username;
    if (!identity) return;

    const role = value?.admin ? 'admin' : 'user';
    const welcomeKey = `onboarding_seen_${identity}_${role}`;

    SecureStore.getItemAsync(welcomeKey)
      .then((seen) => {
        if (!seen) {
          setShowWelcome(true);
        }
      })
      .catch((err) => console.log('Onboarding check failed:', err));
  }, [value?._id, value?.username, value?.admin]);

  async function dismissWelcome() {
    const identity = value?._id || value?.username;
    if (!identity) {
      setShowWelcome(false);
      return;
    }

    const role = value?.admin ? 'admin' : 'user';
    const welcomeKey = `onboarding_seen_${identity}_${role}`;
    await SecureStore.setItemAsync(welcomeKey, 'true');
    setShowWelcome(false);
  }

  //show alert for new transaction
  function alertNew(user) {
    if (user) {
      return (
        <Ionicons name="ellipse" color="#ffcc00" size={9} style={{ top: 1, right: 256, position: "absolute" }} />
      );
    } else {
      return null
    }
  }
  // delay for 1 second
  function Circulation(user) {
    const users = user;
    const adminUsers = users.filter(user => user.admin === true);
    const adminBalance = adminUsers.reduce((accumulator, object) => {
      return accumulator + object.balance;
    }, 0);
    let userTotal = users.reduce((accumulator, current) => accumulator + current.balance, 0)
    let circulationTotal = userTotal - adminBalance;
    if (value.admin && circulationTotal > -1) {
      return (
        <Center mt={createMargin()}>
          <Text p={createPadding()} style={{
            position: "relative",
            fontSize: 17,
            fontWeight: 'bold',
            zIndex: 200000,
            backgroundColor: '#87CEFA',
            borderColor: "lightgray",
            borderWidth: 1,
            padding: 1,
            textAlign: 'center',
            padding: 5,
            width: '100%',
            bottom: 15,
          }}>Current Crew Coins in Circulation: {circulationTotal}</Text>
        </Center>
      )
    } else {
      return null
    }
  }
  function superUser(user, balance) {
    if (user.superUser) {
      return (
        <Ionicons name="infinite" color="#ffcc00" size={55} style={{ top: 1, right: 256, position: "absolute" }} />

      )
    } else {
      return balance
    }
  }
  return (
    <>
      <NativeBaseProvider>
        {AppBar(value, badgeMetrics)}
        <Modal isOpen={showWelcome} onClose={dismissWelcome}>
          <Modal.Content maxWidth="92%">
            <Modal.Header>{value.admin ? "Admin Quick Start" : "Welcome to Crew Coin"}</Modal.Header>
            <Modal.Body>
              {value.admin ? (
                <VStack space={2}>
                  <Text>• Start with the <Text bold>Store</Text>. Add items you know your crew will love. Price how you want.</Text>
                  <Text>• Tell your crew how to <Text bold>Earn</Text>. Use this tab to give specific goals to your crew.</Text>
                  <Text>• Post updates in <Text bold>Announcements</Text> to reward behaior  and make sure everyone sees important news.</Text>
                  <Text>• <Text bold>Send</Text> Crew Coins when your crew deserves rewards.</Text>
                  <Text>• Check <Text bold>History</Text> and <Text bold>Purchases</Text> for activity and accountability.</Text>
                  <Text>• Unlock new features, add administrator accounts, set monthly limits, and build a budget that keeps you on track at <Text bold>www.crewcoin.app</Text></Text>
                </VStack>
              ) : (
                <VStack space={2}>
                  <Text>• Your <Text bold>Wallet</Text> shows your current Crew Coin balance.</Text>
                  <Text>• <Text bold>Announcements</Text> is where admins share updates.</Text>
                  <Text>• <Text bold>Earn</Text> shows you exactly what to do to earn coins.</Text>
                  <Text>• Use <Text bold>Store</Text> to view and request rewards with your coins.</Text>
                  <Text>• <Text bold>History</Text> and <Text bold>Purchases</Text> track your activity.</Text>
                  <Text>• <Text bold>Settings</Text> to view account info and change password.</Text>
                </VStack>
              )}
            </Modal.Body>
            <Modal.Footer>
              <Button onPress={dismissWelcome}>Got it</Button>
            </Modal.Footer>
          </Modal.Content>
        </Modal>

        <Modal isOpen={showBadgeModal} onClose={() => setShowBadgeModal(false)}>
          <Modal.Content maxWidth="92%">
            <Modal.Header>{selectedBadge?.title || 'Badge Details'}</Modal.Header>
            <Modal.Body>
              <VStack space={3}>
                <HStack alignItems="center" space={2}>
                  <Ionicons name={selectedBadge?.icon || 'ribbon-outline'} size={20} color="#d97706" />
                  <Text bold>{selectedBadge?.unlocked ? 'Unlocked' : 'In Progress'}</Text>
                </HStack>
                <Text>{selectedBadge?.info || 'This badge reflects consistent engagement in Crew Coin.'}</Text>
                <Text color="coolGray.700">
                  <Text bold>Why it matters: </Text>
                  {selectedBadge?.impact || 'Regular engagement helps build team motivation, trust, and performance over time.'}
                </Text>
                <Text color="coolGray.600">Progress: {selectedBadge?.progressLabel || 'Keep going to unlock this badge.'}</Text>
                <Box mt="1" h="2" bg="coolGray.200" rounded="full" overflow="hidden">
                  <Box h="2" w={`${Math.max(0, Math.min(100, Number(selectedBadge?.progress || 0)))}%`} bg={selectedBadge?.unlocked ? 'amber.400' : 'coolGray.400'} />
                </Box>
              </VStack>
            </Modal.Body>
            <Modal.Footer>
              <Button onPress={() => setShowBadgeModal(false)}>Close</Button>
            </Modal.Footer>
          </Modal.Content>
        </Modal>
        <Divider />
        <ImageBackground style={styles.image} alt="bg" source={require('../assets/images/bgblue.png')} resizeMode="cover" >
          <ScrollView
            refreshControl={
              <RefreshControl
                refreshing={refreshing}
                onRefresh={onRefresh}
              />
            }
          >
            <VStack h={"100%"} mt={2} flexDirection="column" justifyContent="flex-start">
              <Center>
                <Stack w={"100%"}>
                  <Image alt="topper" style={styles.topper} source={require('../assets/images/crewcoinwhite.png')} resizeMode="contain" />
                </Stack>
              </Center>
              <PresenceTransition visible initial={{
                opacity: 0,
                scale: 0
              }} animate={{
                opacity: 1,
                scale: 1,
                transition: {
                  duration: 450
                }
              }}>
                <Center mt={createMargin() - 6} mb={3}>
                  <View mt={createMargin() - 6} shadow={7}>
                    <Image
                      shadow={7}
                      height={createHeight()}
                      width={createWidth()}
                      style={styles.credit}
                      alt="creditcard1"
                      source={require('../assets/images/crewcoincredit.png')}
                    />
                    <Text shadow={7} style={styles.text}>{value.firstname + " " + value.lastname}</Text>
                    <Text shadow={7} style={styles.text2}>{organization}</Text>
                    <Image shadow={7} style={styles.creditlogo} alt="logo" source={require('../assets/images/creditcardlogo.png')} />
                  </View>
                </Center>

              </PresenceTransition>

              <Center mt={0} mb={2}>

                <Stack
                  borderColor="#b2c2d1"
                  width={"90%"}
                  borderWidth={1}
                  style={{ borderRadius: 14, backgroundColor: 'rgba(255,255,255, 0.95)' }}
                  px={3}
                  pt={3}
                  pb={3}
                  mt={0}
                  shadow={9}
                  space={0}
                >
                  <Text fontSize="2xs" color="coolGray.700" mb="1" mt="-2">Quick Actions</Text>

                  <TouchableOpacity style={{ marginTop: 0 }} onPress={() => { navigation.navigate('Send') }}>
                    <Box style={styles.quickActionPrimary}>
                      <HStack alignItems="center" justifyContent="space-between">
                        <VStack>
                          <Heading size="xs" color="coolGray.900">Send Crew Coins</Heading>
                          <Text fontSize="2xs" color="coolGray.600">Reward your crew</Text>
                        </VStack>
                        <Text fontSize="xl">→</Text>
                      </HStack>
                    </Box>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => { navigation.navigate('Props') }}>
                    <Box style={styles.quickActionPrimaryAlt}>
                      <HStack alignItems="center" justifyContent="space-between">
                        <VStack>
                          <Heading size="xs" color="coolGray.900">Give Props</Heading>
                          <Text fontSize="2xs" color="coolGray.600">Send a quick shoutout</Text>
                        </VStack>
                        <Text fontSize="xl">→</Text>
                      </HStack>
                    </Box>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => { navigation.navigate('History') }}>
                    <Box style={styles.quickActionMiniBlue}>
                      <HStack alignItems="center" justifyContent="space-between">
                        <VStack>
                          <HStack alignItems="center" space={1}>
                            <Heading size="xs" color="coolGray.900">Transactions</Heading>
                            {value?.newTransaction ? (
                              <Box w="2" h="2" rounded="full" bg="amber.400" />
                            ) : null}
                          </HStack>
                          <Text fontSize="2xs" color="coolGray.500">Account activity</Text>
                        </VStack>
                        <Text fontSize="xl">→</Text>
                      </HStack>
                    </Box>
                  </TouchableOpacity>

                  <TouchableOpacity onPress={() => { navigation.navigate('Purchases') }}>
                    <Box style={styles.quickActionMiniAmber}>
                      <HStack alignItems="center" justifyContent="space-between">
                        <VStack>
                          <HStack alignItems="center" space={1}>
                            <Heading size="xs" color="coolGray.900">Purchases</Heading>
                            {value?.newTransaction ? (
                              <Box w="2" h="2" rounded="full" bg="amber.400" />
                            ) : null}
                          </HStack>
                          <Text fontSize="2xs" color="coolGray.500">Reward Redemptions</Text>
                        </VStack>
                        <Text fontSize="xl">→</Text>
                      </HStack>
                    </Box>
                  </TouchableOpacity>
                </Stack>
              </Center>

              <Center mb={1} mt={2}>
                <Stack>
                  <Center>
                    <HStack shadow={3} style={styles.button} alignItems="center">
                      <expoImage.Image
                        source={require('../assets/images/coinIcon2.gif')} // Make sure to provide the correct path to your GIF
                        contentFit="contain"
                        style={styles.coin2}

                      />
                      <Text shadow={1} style={styles.balanceValue}>{superUser(value, value.balance)}</Text>
                    </HStack>
                  </Center>
                </Stack>
              </Center>

              <Center px={4} mt={0} mb={2}>
                <Box
                  width="95%"
                  borderWidth={1}
                  borderColor="coolGray.200"
                  bg="rgba(255,255,255,0.95)"
                  rounded="xl"
                  p="3"
                  shadow={3}
                  mb="4"
                >
                  <HStack justifyContent="space-between" alignItems="center" mb="2">
                    <Heading size="sm" color="coolGray.800">{value?.admin ? 'Motivation Meter' : 'My Badges'}</Heading>
                    <Badge colorScheme="amber" rounded="md" px="2.5" py="1" minW="20" alignItems="center" justifyContent="center">
                      <Text fontSize="xs" fontWeight="700" color="amber.900" numberOfLines={1}>
                        Level {badgeSummary.engagementLevel}
                      </Text>
                    </Badge>
                  </HStack>

                  <Text fontSize="xs" color="coolGray.600" mb="2">
                    {badgeSummary.unlockedCount} of {badgeSummary.badges.length} unlocked
                  </Text>

                  <VStack space={2}>
                    {badgeRows.map((row, rowIndex) => (
                      <HStack key={`badge-row-${rowIndex}`} justifyContent="space-between" alignItems="stretch">
                        {row.map((badge) => (
                          <Box key={badge.key} width="49%">
                            <TouchableOpacity
                              onPress={() => {
                                setSelectedBadge(badge);
                                setShowBadgeModal(true);
                              }}
                            >
                              <Box
                                borderWidth={1}
                                borderColor={badge.unlocked ? 'amber.400' : 'coolGray.300'}
                                bg={badge.unlocked ? 'amber.50' : 'coolGray.100'}
                                rounded="lg"
                                px="2"
                                py="1.5"
                                minH="16"
                                justifyContent="space-between"
                              >
                                <HStack alignItems="center" space={2}>
                                  <Ionicons name={badge.icon} size={16} color={badge.unlocked ? '#d97706' : '#6b7280'} />
                                  <Text flexShrink={1} fontSize="xs" fontWeight="700" color="coolGray.800">{badge.title}</Text>
                                </HStack>
                                <Text fontSize="9" color="coolGray.600" mt="1" numberOfLines={1}>{badge.progressLabel}</Text>
                                <Box mt="1" h="1.5" bg="coolGray.200" rounded="full" overflow="hidden">
                                  <Box h="1.5" w={`${badge.progress}%`} bg={badge.unlocked ? 'amber.400' : 'coolGray.400'} />
                                </Box>
                              </Box>
                            </TouchableOpacity>
                          </Box>
                        ))}
                        {row.length === 1 ? <Box width="49%" /> : null}
                      </HStack>
                    ))}
                  </VStack>

                  {badgeSummary.nextBadge ? (
                    <Text fontSize="xs" color="coolGray.700" mt="1">
                      Next up: {badgeSummary.nextBadge.title}
                    </Text>
                  ) : (
                    <Text fontSize="xs" color="emerald.700" mt="1">All current badges unlocked 🎉</Text>
                  )}
                </Box>
              </Center>

              {Circulation(userData)}
              <View>
              </View>
            </VStack>
          </ScrollView>
        </ImageBackground>
      </NativeBaseProvider>
    </>
  );
}

function getLatestHeaderBadgeIcon(value) {
  const history = Array.isArray(value?.history) ? value.history : [];
  const earnedCoins = history.filter((i) => String(i?.action || '').toLowerCase().includes('received')).reduce((s, i) => s + (Number(i?.amount) || 0), 0);
  const purchases = history.filter((i) => String(i?.action || '').toLowerCase().includes('purchased')).length;
  const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
  const sentToCrew7DayCount = history.filter((i) => {
    const isSent = String(i?.action || '').toLowerCase().includes('sent');
    const d = new Date(i?.date || 0);
    return isSent && !Number.isNaN(d.getTime()) && d.getTime() >= sevenDaysAgo;
  }).length;
  const thirtyDaysAgo = Date.now() - (30 * 24 * 60 * 60 * 1000);
  const activeDays = new Set(
    history
      .map((i) => new Date(i?.date || 0))
      .filter((d) => !Number.isNaN(d.getTime()) && d.getTime() >= thirtyDaysAgo)
      .map((d) => d.toISOString().slice(0, 10))
  ).size;

  const adminBadges = [
    { icon: 'paper-plane-outline', unlocked: sentToCrew7DayCount >= 1 },
    { icon: 'calendar-outline', unlocked: activeDays >= 7 },
  ];
  const crewBadges = [
    { icon: 'medal-outline', unlocked: earnedCoins >= 100 },
    { icon: 'trophy-outline', unlocked: earnedCoins >= 500 },
    { icon: 'flame-outline', unlocked: activeDays >= 7 },
    { icon: 'cart-outline', unlocked: purchases >= 1 },
  ];

  const latest = [...(value?.admin ? adminBadges : crewBadges)].reverse().find((b) => b.unlocked);
  return latest?.icon || null;
}

function AppBar(value, badgeMetrics) {
  const latestBadgeIcon = getLatestHeaderBadgeIcon(value);

  return (
    <>
      <Box safeAreaTop backgroundColor="#ffffff" />
      <HStack bg='#ffffff' px="5" py="2" justifyContent='space-between' alignItems='center' borderBottomWidth={1} borderColor="coolGray.200">
        <HStack space="4" alignItems='center'>
          <Image alt="logo" style={styles.coin} source={require('../assets/images/crewcoinlogo.png')} />
        </HStack>
        <VStack alignItems="flex-end" maxW="55%">
          <HStack space="1" alignItems="center" justifyContent="flex-end">            {latestBadgeIcon ? (
              <Badge colorScheme="amber" rounded="full" px="2" py="0.5">
                <Ionicons name={latestBadgeIcon} size={16} color="#0284c7" />
              </Badge>
            ) : null}
            <Text px="1" style={styles.icon} numberOfLines={1}>
              {value.firstname + " " + value.lastname}
            </Text>
          </HStack>
        </VStack>
      </HStack>

    </>
  )
}

const styles = StyleSheet.create({

  topper: {
    width: 460,
    resizeMode: 'contain',
    position: 'relative',
    resizeMode: 'contain',
    marginBottom: "-15%",
    marginTop: "-15%",
    transform: [{ translateY: -20 }],
  },
  button: {
    backgroundColor: '#ffffff',
    borderColor: "#e6e6e6",
    borderWidth: 1,
    position: 'relative',
    marginTop: -10,
    borderTopRightRadius: 40,
    borderTopLeftRadius: 40,
    borderBottomRightRadius: 40,
    borderBottomLeftRadius: 40,
    width: "79%",
    paddingRight: 11,
    paddingLeft: 11,
    paddingTop: 1,
    paddingBottom: 1,
    resizeMode: 'contain',
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: "4%",
  },

  heading: {
    color: 'black',
    fontSize: 40,
    fontWeight: 'bold',
    textAlign: 'center',
    paddingTop: '5%',
  },

  icon: {
    color: '#111827',
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  credit: {
    resizeMode: 'contain',
    borderRadius: 8,
    position: 'relative',
    padding: 0,
    elevation: 8,
    shadowColor: '#0f172a',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.22,
    shadowRadius: 12,
  },
  creditlogo: {
    position: 'absolute',
    zIndex: 1999,
    resizeMode: 'contain',
    height: 160,
    top: 107,
    left: 195,
  },

  text: {
    position: 'absolute',
    color: 'black',
    fontSize: 21,
    fontWeight: 'bold',
    top: 165,
    left: '9%',
    opacity: 0.8,
    zIndex: 1000,
  },
  text2: {
    position: 'absolute',
    color: '#0709FE',
    fontSize: 21,
    fontWeight: 'bold',
    top: 187,
    left: '9%',
    opacity: 0.8,
    zIndex: 1000,

  },
  text3: {
    paddingTop: 30,
    color: 'black',
    fontSize: 50,
    fontWeight: 'bold',
    zIndex: 2,
    opacity: 0.8,
  },
  icon2: {
    color: 'black',
    fontSize: 42,
    fontWeight: 'bold',
    paddingTop: 23,
    marginTop: 6,
    opacity: 0.9,
    fontFamily: 'System',
  },
  coin: {
    width: 200,
    resizeMode: 'contain',
    height: 50,
    marginLeft: -21,
  },
  coin2: {
    width: 35,
    height: 35,
    marginTop: 0,
    marginRight: 8,
    position: 'relative',
  },
  quickActionPrimary: {
    backgroundColor: '#e0f2fe',
    borderWidth: 1,
    borderColor: '#38bdf8',
    borderRadius: 11,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  quickActionPrimaryAlt: {
    backgroundColor: '#fff7d6',
    borderWidth: 1,
    borderColor: '#facc15',
    borderRadius: 11,
    paddingVertical: 6,
    paddingHorizontal: 10,
    marginBottom: 4,
  },
  quickActionMiniBlue: {
    backgroundColor: '#f0f9ff',
    borderWidth: 1,
    borderColor: '#7dd3fc',
    borderRadius: 11,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minHeight: 50,
    justifyContent: 'center',
    position: 'relative',
    marginTop: 0,
    marginBottom: 4,
  },
  quickActionMiniAmber: {
    backgroundColor: '#fffbeb',
    borderWidth: 1,
    borderColor: '#fbbf24',
    borderRadius: 11,
    paddingVertical: 6,
    paddingHorizontal: 10,
    minHeight: 50,
    justifyContent: 'center',
    position: 'relative',
    marginTop: 0,
    marginBottom: 4,
  },
  balanceValue: {
    color: "#ffcc00",
    fontSize: 48,
    fontWeight: "700",
    lineHeight: 54,
    textAlignVertical: "center",
    includeFontPadding: false,
  },
  image: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    width: '100%',
    height: '100%',
  },
});

















