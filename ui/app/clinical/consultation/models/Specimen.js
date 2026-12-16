'use strict';

Bahmni.Clinical.Specimen = function (specimen, allSamples) {
    var self = this;
    self.uuid = specimen && specimen.uuid;
    self.dateCollected = specimen && Bahmni.Common.Util.DateUtil.getDateWithoutTime(specimen.dateCollected);
    self.type = specimen && specimen.type;
    self.typeFreeText = specimen && specimen.typeFreeText;
    self.identifier = specimen && specimen.identifier;
    self.sample = specimen && specimen.sample && specimen.sample.additionalAttributes ? specimen.sample : {additionalAttributes: []};
    self.report = specimen && specimen.report && specimen.report.results ? specimen.report : {results: []};
    self.existingObs = specimen && specimen.existingObs;
    self.sampleReceptionObs = null;

    self.typeObservation = new Bahmni.ConceptSet.SpecimenTypeObservation(self, allSamples);

    var matchesReceptionConcept = function (obs) {
        if (!obs || !obs.concept) {
            return false;
        }
        var target = "date of sample reception";
        var name = obs.concept.name && obs.concept.name.toLowerCase();
        var shortName = obs.concept.shortName && obs.concept.shortName.toLowerCase();
        var label = obs.label && obs.label.toLowerCase();
        return name === target || shortName === target || label === target || (name && name.indexOf(target) !== -1);
    };

    var findReceptionObservation = function (obsList) {
        if (!obsList || !obsList.length) {
            return null;
        }
        for (var i = 0; i < obsList.length; i++) {
            var obs = obsList[i];
            if (obs && obs.isObservation && matchesReceptionConcept(obs)) {
                return obs;
            }
            if (obs && obs.groupMembers && obs.groupMembers.length) {
                var nested = findReceptionObservation(obs.groupMembers);
                if (nested) {
                    return nested;
                }
            }
        }
        return null;
    };

    self.getSampleReceptionObservation = function () {
        if (self.sampleReceptionObs && self.sampleReceptionObs.isObservation) {
            return self.sampleReceptionObs;
        }
        var additionalAttributes = self.sample && self.sample.additionalAttributes;
        var list = angular.isArray(additionalAttributes) ? additionalAttributes : (additionalAttributes ? [additionalAttributes] : []);
        var obs = findReceptionObservation(list);
        if (obs) {
            obs.hidden = true;
            self.sampleReceptionObs = obs;
        }
        return obs;
    };

    self.isSampleReceptionDateDirty = function () {
        return !!(self.sampleReceptionObs && self.sampleReceptionObs.value === "Invalid Datetime");
    };

    var isDirtyRuleForFreeText = function () {
        return (self.type && self.type.name === "Other" && !self.typeFreeText);
    };

    var clearObservations = function (obs) {
        angular.forEach(obs, function (ob) {
            ob.value = undefined;
            clearObservations(ob.groupMembers);
        });
    };

    self.isDirty = function () {
        return (self.dateCollected && !self.type) ||
        (!self.dateCollected && !self.type && self.isAdditionalAttriburtesFilled()) ||
        (!self.dateCollected && self.type) ||
        (!self.dateCollected && !self.type && self.identifier) ||
        isDirtyRuleForFreeText() ||
        self.isSampleReceptionDateDirty() ? true : false;
    };

    self.isDirtyRuleForIdentifier = function () {
        return (!self.identifier && self.dateCollected && self.type) ? true : false;
    };

    self.isEmpty = function () {
        return !self.dateCollected && !self.identifier && !self.type && !self.typeFreeText;
    };

    function hasResults () {
        return self && self.report && self.report.results && self.report.results.length > 0;
    }

    self.atLeastOneResult = function () {
        return hasResults() && !!self.report.results[0].value;
    };

    self.isDateCollectedDirty = function () {
        return !self.dateCollected && self.hasIllegalDateCollected;
    };

    self.isTypeDirty = function () {
        return !self.type && self.hasIllegalType;
    };

    self.isTypeFreeTextDirty = function () {
        return !self.typeFreeText && self.hasIllegalTypeFreeText;
    };

    self.isIdentifierDirty = function () {
        return !self.identifier && self.hasIllegalIdentifier;
    };

    self.isAdditionalAttriburtesFilled = function () {
        var additionalAttributes = self.sample && self.sample.additionalAttributes[0] && self.sample.additionalAttributes[0].groupMembers;
        for (var i in additionalAttributes) {
            if (additionalAttributes[i].value) {
                return true;
            }
        }
        return false;
    };

    self.isExistingSpecimen = function () {
        return self.uuid;
    };

    self.voidIfEmpty = function () {
        if (self.isEmpty() && self.isExistingSpecimen()) {
            self.setMandatoryFieldsBeforeSavingVoidedSpecimen();
            return true;
        }
        return false;
    };

    self.setMandatoryFieldsBeforeSavingVoidedSpecimen = function () {
        self.voided = true;
        self.dateCollected = self.typeObservation.dateCollected;
        self.type = self.typeObservation.type;
        self.sampleReceptionObs = null;
        clearObservations(self.sample.additionalAttributes);
        clearObservations(self.report.results);
    };
};
