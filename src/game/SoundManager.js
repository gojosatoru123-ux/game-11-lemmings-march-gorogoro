import { CPlayer } from './player-small.js';
import { songShotgunAndBounce, songExplosion, songExit, songLevelWon, songLevelLost, songMusic } from './songs.js';

export function SoundManager(persistentData) {
	this.persistentData = persistentData;
	try {
			var audioTag = new Audio("");
			var wavSupported = audioTag.canPlayType('audio/wav');
			this.audioTagSupport = (wavSupported=="probably" || wavSupported=="maybe");
		} catch (e) {
			this.audioTagSupport = false;
		}
	this.initProgress = 0;
}

SoundManager.prototype = {
	initMusic : function() {
		if (this.audioTagSupport) {
			switch (this.initProgress) {
				case 0 :
					this.songGen = new CPlayer();
					this.songGen.init(songShotgunAndBounce);
					break;
				case 2 : 
					this.songGen = new CPlayer();
					this.songGen.init(songExplosion);
					break;
				case 3 :
					this.songGen = new CPlayer();
					this.songGen.init(songExit);
					break;
				case 4 : 
					this.songGen = new CPlayer();
					this.songGen.init(songLevelWon);
					break;
				case 6 : 
					this.songGen = new CPlayer();
					this.songGen.init(songLevelLost);
					break;
				case 7 : 
					this.songGen = new CPlayer();
					this.songGen.init(songMusic);
					break;
			}
			if (this.songGen) this.songGen.generate();
			switch (this.initProgress) {
				case 0 :
					this.audioShotgun = new Audio(URL.createObjectURL(new Blob([this.songGen.createWave()], {type: "audio/wav"})));
					break;
				case 1 : 
					this.audioShotgunAndBounce = new Audio(URL.createObjectURL(new Blob([this.songGen.createWave()], {type: "audio/wav"})));
					break;
				case 2 :
					this.audioExplosion = new Audio(URL.createObjectURL(new Blob([this.songGen.createWave()], {type: "audio/wav"})));
					break;
				case 3 :
					this.audioExit = new Audio(URL.createObjectURL(new Blob([this.songGen.createWave()], {type: "audio/wav"})));
					break;
				case 5 :
					this.audioLevelWon = new Audio(URL.createObjectURL(new Blob([this.songGen.createWave()], {type: "audio/wav"})));
					break;
				case 6 :
					this.audioLevelLost = new Audio(URL.createObjectURL(new Blob([this.songGen.createWave()], {type: "audio/wav"})));
					break;
				case 11 : 
					this.audioMusic = new Audio(URL.createObjectURL(new Blob([this.songGen.createWave()], {type: "audio/wav"})));
					this.audioMusic.loop = true;
					break;
			}
			++this.initProgress;
			return (this.initProgress==12);
		} else {
			return true;
		}
	},
	sfxFlagChanged : function() {
		if (this.audioTagSupport) { 
			if (!this.persistentData.soundOn) {
				if(this.audioShotgun) this.audioShotgun.pause();
				if(this.audioShotgunAndBounce) this.audioShotgunAndBounce.pause();
				if(this.audioExplosion) this.audioExplosion.pause();
				if(this.audioExit) this.audioExit.pause();
				if(this.audioLevelWon) this.audioLevelWon.pause();
				if(this.audioLevelLost) this.audioLevelLost.pause();
			}
		}
	},
	startMusic : function() {
		if (this.audioTagSupport && this.persistentData.musicOn && this.audioMusic) {
			this.audioMusic.currentTime=0;
			this.audioMusic.play().catch(e => console.log(e));
		}
	},
	stopMusic : function() {
		if (this.audioTagSupport && this.audioMusic) {
			this.audioMusic.pause();
		}
	},	 
	playShotgun : function() {
		if (this.audioTagSupport && this.persistentData.soundOn && this.audioShotgun) {
			this.audioShotgun.currentTime=0;
			this.audioShotgun.play().catch(e => console.log(e));
		}
	},
	playShotgunAndBounce : function() {
		if (this.audioTagSupport && this.persistentData.soundOn && this.audioShotgunAndBounce) {
			this.audioShotgunAndBounce.currentTime=0;
			this.audioShotgunAndBounce.play().catch(e => console.log(e));
		}
	},
	playExplosion : function() {
		if (this.audioTagSupport && this.persistentData.soundOn && this.audioExplosion) {
			this.audioExplosion.currentTime=0;
			this.audioExplosion.play().catch(e => console.log(e));
		}
	},
	playExit : function() {
		if (this.audioTagSupport && this.persistentData.soundOn && this.audioExit) {
			this.audioExit.currentTime=0;
			this.audioExit.play().catch(e => console.log(e));
		}
	},
	playLevelWon : function() {
		if (this.audioTagSupport && this.persistentData.soundOn && this.audioLevelWon) {
			this.audioLevelWon.currentTime=0;
			this.audioLevelWon.play().catch(e => console.log(e));
		}
	},
	playLevelLost : function() {
		if (this.audioTagSupport && this.persistentData.soundOn && this.audioLevelLost) {
			this.audioLevelLost.currentTime=0;
			this.audioLevelLost.play().catch(e => console.log(e));
		}
	}
}
