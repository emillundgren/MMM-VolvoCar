Module.register("MMM-VolvoCar", {

    defaults: {
		// SETTINGS: MMM-VolvoCar module
		moduleDataRefreshInterval: 10 * 60 * 1000,

        // SETTINGS: Authorization
        authUrl: "https://auth.volvocars.com/realms/volvocars/protocol/openid-connect/auth",
        authTokenUrl: "https://auth.volvocars.com/realms/volvocars/protocol/openid-connect/token",
        authScope: "openid conve:fuel_status conve:brake_status conve:doors_status location:read conve:diagnostics_workshop conve:trip_statistics conve:environment conve:odometer_status conve:engine_status conve:lock_status conve:vehicle_relation conve:windows_status conve:tyre_status conve:connectivity_status energy:state:read energy:capability:read conve:battery_charge_level conve:diagnostics_engine_status conve:warnings",
        authClientId: null,
        authClientSecret: null,
        authRedirectUri: null,
        authShowQrCode: true,

        // SETTINGS: API
        apiBaseUrl: "https://api.volvocars.com",
        apiKey: null,
        apiUseSampleDataFile: false,
		apiSampleDataFile: './modules/MMM-VolvoCar/assets/sampleData.json',

        // SETTINGS: Car
        carVin: null,
        carFuelTankSize: 60,

        // SETTINGS: Leasing Parameters
        leasingCar: false,
        leasingStartDate: null,
        leasingEndDate: null,
        leasingKmLimit: null,
        leasingStartOdometer: 0,
        leasingCostPerOverageKm: null,
        leasingCostPerOverageKmCurrency: null,

        // SETTINGS: Display
		// Header Image
		hideHeaderImage: false,
		headerImageLayout: 1,
        headerImageZoomFactor: 1.0,
		hideHeaderImageTextModel: false,
		hideHeaderImageTextCustom: false,
		headerImageCustomText: null,

		// Statusbars
		hideStatusbar: false,
		useStatusbarChargingAnimation: true,
		useStatusbarColor: true,
		statusbarColorDangerMinMax: [0, 10],
		statusbarColorWarnMinMax: [11, 20],

        // Leasing Info
        hideLeasingInfo: false,
        useLeasingbarColor: true,
		leasingbarColorWarnMinMax: [5, 20],
		leasingbarColorCritMinMax: [20, Infinity],

		// Info Icons
		hideInfoIcons: false,

		// Alert Icons
		hideAlertIcons: false,

		// Last Updated
		hideLastUpdated: false,
		dateFormat: 'YYYY-MM-DD HH:mm:ss',
    },

    start() {
        // Set parameter starting values
        this.loading        = true;
        this.loadingReason  = "init";
        this.authenticated  = false;
        this.error          = false;
        this.authUrl        = null;
        this.qrCode         = null;
        this.carData        = null;
        this.lastUpdated    = null;

        // Define files per instance
        this.config.authTokenFile   = `./modules/MMM-VolvoCar/vcapi/token-${this.identifier}.json`,
        this.config.headerImageFile = `./modules/MMM-VolvoCar/assets/headerImage-${this.identifier}.png`,

        // Initialize the module
        this.sendSocketNotification("MMMVC_INIT_MODULE", {
            identifier: this.identifier,
            config:     this.config,
        });
    },

    getScripts: function () {
		return [
			'utils\\leasingInfoCalculation.js',
		]
	},

    getStyles: function () {
		return [
			'assets\\MMM-VolvoCar.css',
		]
	},

    getTranslations() {
        return {
			en: "translations/en.json",
			sv: "translations/sv.json"
		};
    },

    getTemplate() {
        return "templates\\MMM-VolvoCar.njk"
    },

    getTemplateData() {
        var templateData = {
            loading:        this.loading,
            loadingReason:  this.loadingReason,
            error:          this.error,
            errorReason:    this.errorReason,
            authenticated:  this.authenticated,
            authUrl:        this.authUrl,
            qrCode:         this.qrCode,
            config:         this.config,
            carData:        this.carData,
            leasingInfo:    !this.config.leasingCar ? null : leasingInfo.calculate(this.config, this.carData?.odometer?.data?.odometer?.value),
            lastUpdated:    this.lastUpdated,
        }
        return templateData
    },

    socketNotificationReceived(notification, payload) {
        if (payload?.identifier && payload.identifier !== this.identifier) {
            return;
        }

        if (notification === "MMMVC_INIT_ERROR") {
            Log.error(`${this.identifier}: Initialization error`);
            this.loading    = false;
            this.error      = true;
            this.errorReason= "init";
            this.carData    = null;
            this.updateDom();
        }

        if (notification === "MMMVC_AUTH_NEEDED") {
            fetch(`/MMM-VolvoCar/generate-url/${this.identifier}`)
                .then(response => response.text())
                .then(authUrl => {
                    this.authUrl = authUrl;
                    this.sendSocketNotification("MMMVC_GENERATE_QR_CODE", {
                        identifier: this.identifier,
                        authUrl,
                    });
                });
        }

        if (notification === "MMMVC_SHOW_AUTH") {
            this.loading        = false;
            this.loadingReason  = "auth";
            this.qrCode = payload.qrCode;
            this.updateDom();
        }

        if (notification === "MMMVC_AUTH_SUCCESSFUL") {
            this.authenticated  = true;
            this.loading        = true;
            this.loadingReason  = "fetching";
            this.updateDom();
            this.sendSocketNotification('MMMVC_FETCH_DATA', {
                identifier: this.identifier,
            });
            this.startLoop();
        }

        if (notification === "MMMVC_FETCH_ERROR") {
            Log.error(`${this.identifier}: API Fetch error`);
            this.loading    = false;
            this.error      = true;
            this.errorReason= "apifetch";
            this.carData    = null;
            this.updateDom();
        }

        if (notification === "MMMVC_REDRAW_MODULE") {
            const now           = moment();
            this.loading        = false;
            this.loadingReason  = null;
            this.error          = null;
            this.carData        = payload.data;
            this.lastUpdated    = now.format(this.config.dateFormat);
            this.updateDom();
        }

        if (notification === "MMMVC_UPDATE_DOM") {
            this.updateDom();
        }
    },

    startLoop: function () {
		Log.info(`${this.identifier} is starting the update loop`);
		window.setInterval(() => {
			this.sendSocketNotification('MMMVC_FETCH_DATA', {
                identifier: this.identifier,
            });
		}, this.config.moduleDataRefreshInterval );
	},
});
