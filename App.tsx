// App.js
import React, { useMemo, useState, useEffect } from "react";
import { View, Text, Pressable, SafeAreaView, Alert, StyleSheet } from "react-native";
import { ANSWERS, VALID } from "./words";

const ROWS = 6;
const COLS = 5;

const KEY_ROWS = [
  ["Q","W","E","R","T","Y","U","I","O","P"],
  ["A","S","D","F","G","H","J","K","L"],
  ["ENTER","Z","X","C","V","B","N","M","⌫"]
];

function pickAnswer() {
  // Random today (or just random on load)
  const idx = Math.floor(Math.random() * ANSWERS.length);
  return ANSWERS[idx].toUpperCase();
}

function evaluateGuess(guess, answer) {
  // Returns array of statuses: "correct" | "present" | "absent"
  const g = guess.split("");
  const a = answer.split("");
  const result = Array(COLS).fill("absent");
  const remaining = {};

  // First pass: mark correct and count remaining letters in answer
  for (let i = 0; i < COLS; i++) {
    if (g[i] === a[i]) {
      result[i] = "correct";
    } else {
      remaining[a[i]] = (remaining[a[i]] || 0) + 1;
    }
  }

  // Second pass: mark present where applicable
  for (let i = 0; i < COLS; i++) {
    if (result[i] === "correct") continue;
    const ch = g[i];
    if (remaining[ch]) {
      result[i] = "present";
      remaining[ch] -= 1;
    }
  }
  return result;
}

export default function App() {
  const [answer, setAnswer] = useState(pickAnswer);
  const [board, setBoard] = useState(Array.from({ length: ROWS }, () => Array(COLS).fill("")));
  const [statuses, setStatuses] = useState(Array.from({ length: ROWS }, () => Array(COLS).fill(null)));
  const [row, setRow] = useState(0);
  const [col, setCol] = useState(0);
  const [gameOver, setGameOver] = useState(false);
  const [keyboardState, setKeyboardState] = useState({}); // letter -> "correct"|"present"|"absent"

  useEffect(() => {
    // Reset keyboard colors when answer changes
    setKeyboardState({});
  }, [answer]);

  const currentGuess = useMemo(() => board[row]?.join("") ?? "", [board, row]);

  function setKeyColor(letter, status) {
    // Keep the best status seen so far: correct > present > absent
    const rank = { correct: 3, present: 2, absent: 1, undefined: 0 };
    const prev = keyboardState[letter];
    if (rank[status] > rank[prev]) {
      setKeyboardState((s) => ({ ...s, [letter]: status }));
    }
  }

  function onKeyPress(key) {
    if (gameOver) return;

    if (key === "ENTER") {
      if (col < COLS) return; // need full word
      const guess = board[row].join("").toLowerCase();
      if (!VALID.includes(guess)) {
        Alert.alert("Not in word list");
        return;
      }

      const res = evaluateGuess(guess.toUpperCase(), answer);
      const newStatuses = statuses.map((r, i) => (i === row ? res : r));
      setStatuses(newStatuses);

      // Update keyboard coloring
      for (let i = 0; i < COLS; i++) {
        setKeyColor(board[row][i], res[i]);
      }

      const isWin = res.every((s) => s === "correct");
      if (isWin) {
        setGameOver(true);
        Alert.alert("You got it!", `Answer: ${answer}`);
        return;
      }

      if (row === ROWS - 1) {
        setGameOver(true);
        Alert.alert("Out of tries", `Answer was: ${answer}`);
        return;
      }

      setRow((r) => r + 1);
      setCol(0);
      return;
    }

    if (key === "⌫") {
      if (col > 0) {
        const nb = board.map((r, i) => (i === row ? [...r] : r));
        nb[row][col - 1] = "";
        setBoard(nb);
        setCol((c) => c - 1);
      }
      return;
    }

    // Letter
    if (col < COLS && /^[A-Z]$/.test(key)) {
      const nb = board.map((r, i) => (i === row ? [...r] : r));
      nb[row][col] = key;
      setBoard(nb);
      setCol((c) => c + 1);
    }
  }

  function reset() {
    setAnswer(pickAnswer());
    setBoard(Array.from({ length: ROWS }, () => Array(COLS).fill("")));
    setStatuses(Array.from({ length: ROWS }, () => Array(COLS).fill(null)));
    setRow(0);
    setCol(0);
    setGameOver(false);
    setKeyboardState({});
  }

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Text style={styles.title}>Wordle (Expo)</Text>

        {/* Board */}
        <View style={styles.board}>
          {board.map((r, rIdx) => (
            <View key={rIdx} style={styles.row}>
              {r.map((ch, cIdx) => {
                const st = statuses[rIdx][cIdx];
                return (
                  <View key={cIdx} style={[styles.cell, st && cellStyleFor(st)]}>
                    <Text style={styles.cellText}>{ch}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        {/* Keyboard */}
        <View style={{ height: 16 }} />
        {KEY_ROWS.map((r, i) => (
          <View key={i} style={styles.keyRow}>
            {r.map((k) => {
              const st = keyboardState[k];
              return (
                <Pressable
                  key={k}
                  onPress={() => onKeyPress(k)}
                  style={({ pressed }) => [
                    styles.key,
                    k === "ENTER" || k === "⌫" ? styles.keyWide : null,
                    st && keyStyleFor(st),
                    pressed && { opacity: 0.8 }
                  ]}
                >
                  <Text style={styles.keyText}>{k}</Text>
                </Pressable>
              );
            })}
          </View>
        ))}

        <View style={{ height: 16 }} />
        <Pressable onPress={reset} style={styles.resetBtn}>
          <Text style={styles.resetText}>New Game</Text>
        </Pressable>

        <Text style={styles.footer}>Answer (debug): {answer}</Text>
      </View>
    </SafeAreaView>
  );
}

function cellStyleFor(status) {
  switch (status) {
    case "correct":
      return { backgroundColor: "#6aaa64", borderColor: "#6aaa64" };
    case "present":
      return { backgroundColor: "#c9b458", borderColor: "#c9b458" };
    default:
      return { backgroundColor: "#3a3a3c", borderColor: "#3a3a3c" };
  }
}

function keyStyleFor(status) {
  switch (status) {
    case "correct":
      return { backgroundColor: "#6aaa64" };
    case "present":
      return { backgroundColor: "#c9b458" };
    default:
      return { backgroundColor: "#3a3a3c" };
  }
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#111" },
  container: { flex: 1, alignItems: "center", padding: 16 },
  title: { color: "white", fontSize: 24, fontWeight: "700", marginVertical: 8 },
  board: { marginTop: 8 },
  row: { flexDirection: "row", gap: 8, marginBottom: 8 },
  cell: {
    width: 52, height: 52, borderWidth: 2, borderColor: "#3a3a3c",
    alignItems: "center", justifyContent: "center", backgroundColor: "#121213"
  },
  cellText: { color: "white", fontSize: 22, fontWeight: "700" },

  keyRow: { flexDirection: "row", gap: 8, marginBottom: 8, justifyContent: "center" },
  key: {
    paddingVertical: 12, paddingHorizontal: 10, backgroundColor: "#818384",
    borderRadius: 6, minWidth: 30, alignItems: "center", justifyContent: "center"
  },
  keyWide: { minWidth: 56 },
  keyText: { color: "white", fontWeight: "700" },

  resetBtn: {
    backgroundColor: "#444", paddingVertical: 10, paddingHorizontal: 16, borderRadius: 8
  },
  resetText: { color: "white", fontWeight: "700" },

  footer: { color: "#999", marginTop: 10, fontSize: 12 }
});
