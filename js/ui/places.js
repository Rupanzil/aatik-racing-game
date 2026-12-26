// How places and times are written.

const PLACES = ['1st', '2nd', '3rd', '4th'];
const PLACE_COLORS = ['#ffc72e', '#d5dbe6', '#e0935a', '#fff6e3'];

const formatTime = (time) => `${Math.floor(time / 60)}:${(time % 60).toFixed(1).padStart(4, '0')}`;
