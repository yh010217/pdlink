package com.devpbara.intellij.api;

/** 스펙 조회 결과. */
public sealed interface SpecLookup {

    record Found(SpecDetail spec) implements SpecLookup {
    }

    record NotFound() implements SpecLookup {
    }

    record Unauthorized() implements SpecLookup {
    }

    record Failed(String message) implements SpecLookup {
    }
}
